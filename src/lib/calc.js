/**
 * 核心计算引擎 —— 纯函数，无副作用，便于测试。
 *
 * 口径约定：
 * 1. 所有「今天物价」口径的金额才参与目标计算（因为投资账户赚的是实际收益）；
 * 2. 名义金额（未来真金白银）仅用于展示，让用户看到「到时候要花多少钱」；
 * 3. 被动收入乘数 M = 12 ÷ 实际收益率(%)，2.5% 对应 480。
 */

/** 解析金额输入：支持「12万」「1.5亿」「8000」等写法。 */
export function parseAmount(raw, unit = 'yuan') {
  if (raw === null || raw === undefined) return { ok: false, error: 'empty' };
  let s = String(raw).trim().replace(/[\s,，]/g, '');
  if (s === '') return { ok: false, error: 'empty' };
  let sign = 1;
  if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1);
  }
  let mult = unit === 'wan' ? 1e4 : 1;
  const last = s.slice(-1);
  if (last === '万') {
    mult = 1e4;
    s = s.slice(0, -1);
  } else if (last === '亿') {
    mult = 1e8;
    s = s.slice(0, -1);
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, error: 'invalid' };
  const v = Number(s) * mult * sign;
  if (!Number.isFinite(v)) return { ok: false, error: 'invalid' };
  return { ok: true, value: v };
}

/** 年金现值系数：n 年、每期 r 的普通年金现值。 */
export function annuityPV(ratePerYear, years) {
  if (years <= 0) return 0;
  const i = ratePerYear;
  if (Math.abs(i) < 1e-12) return years;
  return (1 - Math.pow(1 + i, -years)) / i;
}

/** 期末终值系数：n 年、每期 r 的普通年金终值。 */
export function annuityFV(ratePerYear, years) {
  if (years <= 0) return 0;
  const i = ratePerYear;
  if (Math.abs(i) < 1e-12) return years;
  return (Math.pow(1 + i, years) - 1) / i;
}

/**
 * 计算孩子教育成本。
 * @param annualCost 每年教育支出（今天物价，元）
 * @param yearsLeft  距离孩子独立还要几年
 * @param inflation  教育通胀率（%）
 */
export function calcKids(annualCost, yearsLeft, inflation) {
  const g = inflation / 100;
  const n = Math.max(0, Math.round(yearsLeft));
  // 名义总额：逐年按通胀增长
  let nominal = 0;
  for (let t = 0; t < n; t++) nominal += annualCost * Math.pow(1 + g, t);
  // 实际口径（今天购买力）：直接等于每年支出 × 年数
  const real = annualCost * n;
  return { nominal, real, years: n };
}

/**
 * 计算一生医疗成本。
 * @param annualCost 每年医疗支出（今天物价，元）
 * @param yearsLeft  预计还需多少年（按平均寿命估算）
 * @param inflation  医疗通胀率（%），通常高于 CPI
 */
export function calcMedical(annualCost, yearsLeft, inflation) {
  const g = inflation / 100;
  const n = Math.max(0, Math.round(yearsLeft));
  let nominal = 0;
  for (let t = 0; t < n; t++) nominal += annualCost * Math.pow(1 + g, t);
  const real = annualCost * n;
  return { nominal, real, years: n };
}

/**
 * 住房一次性资金占用。
 * rent     —— 一直租房：0（房租已计入日常开销）
 * buy      —— 全款买：全款金额（今天物价）
 * mortgage —— 还有房贷：剩余本金 + 未来月供的现值
 */
export function calcHousing(mode, buyAmount, loanPrincipal, loanMonthly, loanYears, realRate) {
  if (mode === 'rent') {
    return { real: 0, nominal: 0, principal: 0, pvMonthly: 0, note: '一直租房，房租已计入日常开销' };
  }
  if (mode === 'buy') {
    return {
      real: buyAmount,
      nominal: buyAmount,
      principal: buyAmount,
      pvMonthly: 0,
      note: '全款买入，一次性资金占用'
    };
  }
  // 还有房贷
  const pvMonthly = loanMonthly * 12 * annuityPV(realRate, loanYears);
  return {
    real: loanPrincipal + pvMonthly,
    nominal: loanPrincipal + loanMonthly * 12 * loanYears,
    principal: loanPrincipal,
    pvMonthly,
    note: '剩余本金 + 未来月供现值'
  };
}

/**
 * 主计算：算出财富自由所需总资产。
 * @param {object} inp 输入集合
 */
export function computeGoal(inp) {
  const safe = {
    monthlySpend: 0,
    realRate: 2.5,
    kidsCount: 0,
    kidsAnnualCost: 0,
    kidsYearsLeft: 0,
    eduInflation: 0,
    medicalAnnual: 0,
    medicalYears: 0,
    medInflation: 0,
    housingMode: 'rent',
    houseBuy: 0,
    loanPrincipal: 0,
    loanMonthly: 0,
    loanYears: 0,
    currentAsset: 0,
    monthlySave: 0,
    ...inp
  };
  const realRate = safe.realRate / 100;
  // 乘数 = 12 ÷ 实际收益率(%)，2.5% → 12 / 0.025 = 480
  const multiplier = safe.realRate > 0 ? 12 / realRate : 0;

  const daily = safe.monthlySpend > 0 ? multiplier * safe.monthlySpend : 0;

  const kidsTotal =
    safe.kidsCount > 0
      ? safe.kidsCount * calcKids(safe.kidsAnnualCost, safe.kidsYearsLeft, safe.eduInflation).real
      : 0;
  const kidsNominal =
    safe.kidsCount > 0
      ? safe.kidsCount * calcKids(safe.kidsAnnualCost, safe.kidsYearsLeft, safe.eduInflation).nominal
      : 0;

  const medical = calcMedical(safe.medicalAnnual, safe.medicalYears, safe.medInflation);
  const housing = calcHousing(
    safe.housingMode,
    safe.houseBuy,
    safe.loanPrincipal,
    safe.loanMonthly,
    safe.loanYears,
    realRate
  );

  // 总目标：日常开销的被动收入目标 + 三笔一次性资金占用
  const target = daily + kidsTotal + medical.real + housing.real;

  const asset = safe.currentAsset || 0;
  const gap = target - asset;
  // 缺口还差多少被动收入（月）
  const monthlyGap = multiplier > 0 ? gap / multiplier : 0;

  const annual = safe.monthlySpend * 12;
  const fire = {
    p4: annual * 25,
    p35: annual * (12 / 0.035),
    p3: annual * (12 / 0.03),
  };

  return {
    ok: safe.monthlySpend >= 0 && Number.isFinite(multiplier),
    multiplier,
    daily,
    dailyAnnual: annual,
    kids: { real: kidsTotal, nominal: kidsNominal, perChild: safe.kidsCount > 0 ? kidsTotal / safe.kidsCount : 0 },
    medical: { real: medical.real, nominal: medical.nominal },
    housing,
    target,
    asset,
    gap,
    monthlyGap,
    covered: asset >= target,
    free: Math.max(0, monthlyGap),
    fire,
    maxMonthlySpend: multiplier > 0 ? Math.max(0, gap) / multiplier : 0
  };
}

/**
 * 求达到目标需要的年数（月供模型）。
 * 已知：当前资产 A、每月存入 S、目标 T、收益率 r。
 */
export function solveYears(target, current, monthly, realRate) {
  if (current >= target) return 0;
  const i = realRate / 100 / 12;
  if (i <= 0) {
    if (monthly > 0) return (target - current) / (monthly * 12);
    return null;
  }
  if (monthly <= 0 && current <= 0) return null;
  const v = Math.log((target * i + monthly) / (current * i + monthly)) / Math.log(1 + i) / 12;
  return Number.isFinite(v) && v > 0 ? v : null;
}

/**
 * 反向求解：想在 N 年后达到目标，每月要存多少？
 */
export function solveMonthlyFor(target, current, years, realRate) {
  const i = realRate / 100 / 12;
  const n = Math.max(1, Math.round(years * 12));
  if (Math.abs(i) < 1e-12) {
    return Math.max(0, (target - current) / n);
  }
  // current × (1+i)^n + S × annuityFV(i, n) = target
  const fvCurrent = current * Math.pow(1 + i, n);
  const needed = target - fvCurrent;
  if (needed <= 0) return 0;
  return needed / annuityFV(i, n);
}

/**
 * 路径推演：逐年累计资产、累计投入、累计收益。
 * @returns {Array<{year, asset, contributed, gain, target}>}
 */
export function projectPath(inp, goal, horizonYears = 30) {
  const rows = [];
  const realRate = inp.realRate / 100;
  const monthly = inp.monthlySave || 0;
  let asset = inp.currentAsset || 0;
  let contributed = inp.currentAsset || 0;
  const startYear = new Date().getFullYear();
  for (let y = 0; y <= horizonYears; y++) {
    if (y > 0) {
      const gain = asset * realRate + monthly * 12;
      asset = asset + gain;
      contributed += monthly * 12;
    }
    rows.push({
      year: startYear + y,
      asset: Math.round(asset),
      contributed: Math.round(contributed),
      gain: Math.round(asset - contributed),
      target: Math.round(goal.target)
    });
  }
  return rows;
}

/**
 * 敏感性分析：各输入在 ±20% 变动时对总目标的影响幅度。
 */
export function sensitivity(inp, goal) {
  const items = [
    { key: 'monthlySpend', label: '理想月开销', fmt: 'yuan' },
    { key: 'kidsAnnualCost', label: '孩子年教育支出', fmt: 'yuan' },
    { key: 'medicalAnnual', label: '年医疗支出', fmt: 'yuan' },
    { key: 'houseBuy', label: '购房预算', fmt: 'yuan' },
    { key: 'loanPrincipal', label: '房贷剩余本金', fmt: 'yuan' },
    { key: 'realRate', label: '实际收益率', fmt: 'pct' }
  ];
  const out = [];
  for (const it of items) {
    const base = inp[it.key] || 0;
    if (base <= 0 && it.key !== 'realRate') continue;
    const up = { ...inp, [it.key]: base * 1.2 };
    const down = { ...inp, [it.key]: base * 0.8 };
    const gUp = computeGoal(up).target;
    const gDown = computeGoal(down).target;
    out.push({
      label: it.label,
      fmt: it.fmt,
      range: Math.abs(gUp - gDown),
      up: gUp - goal.target,
      down: gDown - goal.target
    });
  }
  out.sort((a, b) => b.range - a.range);
  return out;
}

/**
 * 情景对比：不同实际收益率下的目标。
 */
export function scenarios(inp, goal, rates = [2, 2.5, 3, 3.5, 4]) {
  return rates.map((r) => {
    const g = computeGoal({ ...inp, realRate: r });
    return {
      rate: r,
      multiplier: g.multiplier,
      target: g.target,
      gap: g.gap,
      covered: g.covered
    };
  });
}
