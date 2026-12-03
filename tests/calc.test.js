import { describe, it, expect } from 'vitest';
import {
  parseAmount,
  annuityPV,
  calcKids,
  calcMedical,
  calcHousing,
  computeGoal,
  solveYears,
  solveMonthlyFor,
  projectPath,
  scenarios
} from '../src/lib/calc.js';

describe('parseAmount', () => {
  it('解析纯数字', () => {
    expect(parseAmount('8000')).toEqual({ ok: true, value: 8000 });
  });
  it('解析万', () => {
    expect(parseAmount('150万')).toEqual({ ok: true, value: 1500000 });
  });
  it('解析亿', () => {
    expect(parseAmount('1.5亿')).toEqual({ ok: true, value: 150000000 });
  });
  it('解析带千分位', () => {
    expect(parseAmount('1,234,567')).toEqual({ ok: true, value: 1234567 });
  });
  it('空值报错', () => {
    expect(parseAmount('').ok).toBe(false);
    expect(parseAmount('abc').ok).toBe(false);
  });
  it('支持 wan 单位', () => {
    expect(parseAmount('150', 'wan')).toEqual({ ok: true, value: 1500000 });
  });
});

describe('annuityPV', () => {
  it('零利率返回年数', () => {
    expect(annuityPV(0, 10)).toBe(10);
  });
  it('结果为正且递减', () => {
    const a = annuityPV(0.025, 10);
    const b = annuityPV(0.025, 20);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    // 10年2.5% 的现值系数约为 8.752
    expect(a).toBeCloseTo(8.752, 2);
  });
});

describe('calcKids', () => {
  it('零通胀时名义=实际', () => {
    const r = calcKids(20000, 10, 0);
    expect(r.nominal).toBeCloseTo(200000, 0);
    expect(r.real).toBeCloseTo(200000, 0);
  });
  it('有通胀时名义大于实际', () => {
    const r = calcKids(20000, 10, 3);
    expect(r.nominal).toBeGreaterThan(r.real);
    // 等比数列求和：20000 × (1.03^10 - 1) / 0.03 ≈ 229,277.6
    expect(r.nominal).toBeCloseTo(229277.59, 1);
    expect(r.real).toBeCloseTo(200000, 0);
  });
});

describe('calcMedical', () => {
  it('医疗通胀放大名义值', () => {
    const r = calcMedical(5000, 40, 5);
    expect(r.real).toBeCloseTo(200000, 0);
    expect(r.nominal).toBeGreaterThan(400000);
  });
});

describe('calcHousing', () => {
  it('租房为 0', () => {
    const r = calcHousing('rent', 0, 0, 0, 0, 0.025);
    expect(r.real).toBe(0);
  });
  it('全款等于房款', () => {
    const r = calcHousing('buy', 7000000, 0, 0, 0, 0.025);
    expect(r.real).toBe(7000000);
  });
  it('房贷包含剩余本金与月供现值', () => {
    const r = calcHousing('mortgage', 0, 500000, 8000, 20, 0.025);
    expect(r.principal).toBe(500000);
    expect(r.pvMonthly).toBeGreaterThan(0);
    // 本金 + 20年*9600*年金现值
    expect(r.real).toBeCloseTo(500000 + 8000 * 12 * annuityPV(0.025, 20), 0);
    expect(r.real).toBeGreaterThan(500000 + 8000 * 12 * 20 * 0.5);
  });
});

describe('computeGoal', () => {
  const base = {
    monthlySpend: 15000,
    realRate: 2.5,
    kidsCount: 0,
    kidsAnnualCost: 0,
    kidsYearsLeft: 0,
    eduInflation: 3,
    medicalAnnual: 0,
    medicalYears: 0,
    medInflation: 4,
    housingMode: 'rent',
    houseBuy: 0,
    loanPrincipal: 0,
    loanMonthly: 0,
    loanYears: 0,
    currentAsset: 0,
    monthlySave: 0
  };

  it('乘数 = 12 / 实际收益率', () => {
    expect(computeGoal(base).multiplier).toBeCloseTo(480, 6);
    expect(computeGoal({ ...base, realRate: 3 }).multiplier).toBeCloseTo(400, 6);
    expect(computeGoal({ ...base, realRate: 2 }).multiplier).toBeCloseTo(600, 6);
  });

  it('日常开销目标 = 乘数 × 月开销', () => {
    const g = computeGoal(base);
    expect(g.daily).toBeCloseTo(15000 * 480, 0);
    expect(g.target).toBeCloseTo(g.daily, 0);
  });

  it('总目标 = 日常 + 孩子 + 医疗 + 住房', () => {
    const inp = {
      ...base,
      kidsCount: 1,
      kidsAnnualCost: 30000,
      kidsYearsLeft: 12,
      medicalAnnual: 5000,
      medicalYears: 40,
      housingMode: 'buy',
      houseBuy: 3000000
    };
    const g = computeGoal(inp);
    const expected = g.daily + 30000 * 12 + 5000 * 40 + 3000000;
    expect(g.target).toBeCloseTo(expected, 0);
  });

  it('缺口 = 目标 - 现有资产', () => {
    const g = computeGoal({ ...base, currentAsset: 1000000 });
    expect(g.gap).toBeCloseTo(g.target - 1000000, 0);
  });

  it('资产足够时 covered 为真', () => {
    const g = computeGoal({ ...base, currentAsset: 99999999 });
    expect(g.covered).toBe(true);
    expect(g.gap).toBeLessThan(0);
  });

  it('FIRE 法则：4% = 年开销×25', () => {
    const g = computeGoal(base);
    expect(g.fire.p4).toBeCloseTo(15000 * 12 * 25, 0);
  });
});

describe('solveYears', () => {
  it('已达标返回 0', () => {
    expect(solveYears(100, 200, 1000, 2.5)).toBe(0);
  });
  it('无收益无存入返回 null', () => {
    expect(solveYears(100, 0, 0, 2.5)).toBe(null);
  });
  it('零收益时线性', () => {
    const y = solveYears(120000, 0, 1000, 0);
    expect(y).toBeCloseTo(10, 5);
  });
  it('数值合理：目标越高年数越长', () => {
    const a = solveYears(1000000, 100000, 5000, 2.5);
    const b = solveYears(2000000, 100000, 5000, 2.5);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
  });
  it('反向校验：存 N 年后资产确实达到目标', () => {
    const target = 5000000;
    const monthly = solveMonthlyFor(target, 500000, 10, 2.5);
    const i = 0.025 / 12;
    const n = 120;
    const fv = 500000 * Math.pow(1 + i, n) + monthly * ((Math.pow(1 + i, n) - 1) / i);
    expect(fv).toBeCloseTo(target, -1);
  });
});

describe('solveMonthlyFor', () => {
  it('当前资产已够则为 0', () => {
    expect(solveMonthlyFor(100, 200, 10, 2.5)).toBe(0);
  });
  it('年数越短每月越多', () => {
    const a = solveMonthlyFor(10000000, 0, 5, 2.5);
    const b = solveMonthlyFor(10000000, 0, 20, 2.5);
    expect(a).toBeGreaterThan(b);
  });
});

describe('projectPath', () => {
  it('每年递增', () => {
    const inp = {
      monthlySpend: 15000,
      realRate: 2.5,
      currentAsset: 100000,
      monthlySave: 10000
    };
    const goal = { target: 10000000 };
    const path = projectPath(inp, goal, 10);
    expect(path.length).toBe(11);
    expect(path[1].asset).toBeGreaterThan(path[0].asset);
    expect(path[10].asset).toBeGreaterThan(path[5].asset);
  });
  it('零存入零收益时资产不变', () => {
    const path = projectPath({ realRate: 0, currentAsset: 500000, monthlySave: 0 }, { target: 1 }, 5);
    expect(path[5].asset).toBe(500000);
  });
});

describe('scenarios', () => {
  it('收益率越高目标越低', () => {
    const inp = { monthlySpend: 15000, realRate: 2.5 };
    const s = scenarios(inp, { target: 0 }, [2, 2.5, 3]);
    expect(s[0].target).toBeGreaterThan(s[1].target);
    expect(s[1].target).toBeGreaterThan(s[2].target);
  });
});
