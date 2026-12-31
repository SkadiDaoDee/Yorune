/* Skadi_Hermes · 星GN 风格详细评分模型（公开详情页与私有模板共用）
 * 八项维度 + 子项 → 加权总分。所有输入 0–10，留空/0 视为未填。
 * 只有八项全部完成时才给出总分；总分写入游戏的 rating 字段。
 */
(function (global) {
  'use strict';

  var DIMENSIONS = [
    {
      key: 'production', label: '制作水准', short: '制作', weight: 0.15,
      fields: [
        { key: 'objective', label: '客观制作水准' },
        { key: 'design', label: '设计巧思' }
      ],
      calc: function (v) { return v[0] * 0.4 + v[1] * 0.6; }
    },
    {
      key: 'content', label: '内容饱满度', short: '内容', weight: 0.10,
      fields: [
        { key: 'volume', label: '客观体量' },
        { key: 'quality', label: '内容质量系数' }
      ],
      calc: function (v) {
        var effective = Math.min(v[0], v[0] * v[1] / 8.5);
        var raw = effective * 0.4 + (v[0] * v[1] / 8.5) * 0.6;
        return Math.min(raw, 10);
      }
    },
    {
      key: 'gameplay', label: '游戏性', short: '游戏性', weight: 0.25,
      fields: [{ key: 'score', label: '游戏性' }],
      calc: function (v) { return v[0]; }
    },
    {
      key: 'story', label: '故事性', short: '故事', weight: 0.18,
      fields: [
        { key: 'script', label: '剧本内容' },
        { key: 'narrative', label: '叙事' }
      ],
      calc: function (v) {
        var raw = v[0] * 0.4 + (v[0] * v[1] / 8.5) * 0.6;
        return Math.min(raw, 10);
      }
    },
    {
      key: 'immersion', label: '代入感/沉浸感', short: '沉浸', weight: 0.07,
      fields: [
        { key: 'identification', label: '代入感' },
        { key: 'immersion', label: '沉浸感' }
      ],
      calc: function (v) { return Math.max(v[0], v[1]); }
    },
    {
      key: 'art', label: '美术', short: '美术', weight: 0.10,
      fields: [{ key: 'score', label: '美术' }],
      calc: function (v) { return v[0]; }
    },
    {
      key: 'audiovisual', label: '视听', short: '视听', weight: 0.10,
      fields: [
        { key: 'music', label: '音乐' },
        { key: 'presentation', label: '演出' }
      ],
      calc: function (v) { return v[0] * 0.6 + v[1] * 0.4; }
    },
    {
      key: 'love', label: '爱之力', short: '爱之力', weight: 0.05,
      fields: [{ key: 'score', label: '爱之力' }],
      calc: function (v) { return v[0]; }
    }
  ];

  function clamp(n) { return Math.max(0, Math.min(10, n)); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function readScore(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return null;
    return clamp(n);
  }
  function blankScorecard() {
    var out = {};
    DIMENSIONS.forEach(function (d) {
      out[d.key] = {};
      d.fields.forEach(function (f) { out[d.key][f.key] = null; });
    });
    return out;
  }
  function normalizeScorecard(src) {
    var out = blankScorecard();
    if (!src || typeof src !== 'object') return out;
    DIMENSIONS.forEach(function (d) {
      var raw = src[d.key];
      d.fields.forEach(function (f) {
        var v = null;
        if (raw && typeof raw === 'object') v = readScore(raw[f.key]);
        else if (raw !== null && raw !== undefined && d.fields.length === 1) v = readScore(raw);
        out[d.key][f.key] = v;
      });
    });
    return out;
  }
  function computeScorecard(src) {
    var card = normalizeScorecard(src);
    var dims = [];
    var filledCount = 0;
    var requiredCount = 0;
    var weighted = 0;
    var complete = true;
    DIMENSIONS.forEach(function (d) {
      var vals = d.fields.map(function (f) { return card[d.key][f.key]; });
      var filled = vals.filter(function (v) { return v !== null; }).length;
      filledCount += filled;
      requiredCount += vals.length;
      var allFilled = filled === vals.length;
      var score = allFilled ? round2(clamp(d.calc(vals))) : null;
      if (score === null) complete = false;
      else weighted += score * d.weight;
      dims.push({
        key: d.key,
        label: d.label,
        short: d.short,
        weight: d.weight,
        score: score,
        filled: filled,
        required: vals.length,
        subs: d.fields.map(function (f, i) {
          return { key: f.key, label: f.label, value: vals[i] };
        })
      });
    });
    var total = complete ? round2(clamp(weighted)) : null;
    return {
      dims: dims,
      total: total,
      complete: total !== null,
      filledCount: filledCount,
      requiredCount: requiredCount,
      scorecard: card
    };
  }
  function tier(score) {
    var r = Number(score);
    if (!isFinite(r)) return '尚未评分';
    if (r >= 9.5) return '殿堂级';
    if (r >= 8.5) return '年度挚爱';
    if (r >= 7.5) return '非常推荐';
    if (r >= 6.5) return '值得一玩';
    if (r >= 5) return '中规中矩';
    return '不太合拍';
  }

  global.SKADI_SCORE = {
    dimensions: DIMENSIONS,
    weightsSum: DIMENSIONS.reduce(function (s, d) { return s + d.weight; }, 0),
    empty: blankScorecard,
    normalize: normalizeScorecard,
    compute: computeScorecard,
    tier: tier,
    readScore: readScore
  };
})(typeof window !== 'undefined' ? window : this);
