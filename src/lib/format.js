/** 金额格式化：≥1 万显示「万」，≥1 亿显示「亿」。 */
export function money(v, opts = {}) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const { sign = false, precise = false } = opts;
  const abs = Math.abs(v);
  const s = v < 0 ? '-' : sign && v > 0 ? '+' : '';
  if (abs >= 1e8) {
    const n = abs / 1e8;
    return `${s}${precise ? n.toFixed(2) : n.toFixed(n >= 100 ? 0 : n >= 10 ? 1 : 2)} 亿`;
  }
  if (abs >= 1e4) {
    const n = abs / 1e4;
    return `${s}${precise ? n.toFixed(1) : n.toFixed(n >= 1000 ? 0 : n >= 100 ? 1 : 2)} 万`;
  }
  return `${s}${Math.round(abs).toLocaleString('zh-CN')} 元`;
}

/** 紧凑金额：用于图表与标签。 */
export function compact(v) {
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  if (abs >= 1e8) return (v / 1e8).toFixed(abs >= 1e9 ? 0 : 1) + '亿';
  if (abs >= 1e4) return (v / 1e4).toFixed(abs >= 1e6 ? 0 : 1) + '万';
  return Math.round(v).toLocaleString('zh-CN');
}

/** 年数：0.5 年 → "6 个月"。 */
export function yearsText(y) {
  if (y === null || y === undefined || !Number.isFinite(y)) return '—';
  if (y <= 0) return '已达成';
  if (y < 1) return `${Math.round(y * 12)} 个月`;
  if (y < 10) return `${y.toFixed(1)} 年`;
  return `${Math.round(y)} 年`;
}

/** 百分比 */
export function pct(v, digits = 1) {
  if (!Number.isFinite(v)) return '—';
  return v.toFixed(digits) + '%';
}
