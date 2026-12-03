/** 预设档位与文案配置。 */

export const PRESETS = {
  monthlySpend: [
    { value: 2456, label: '全国人均 2,456' },
    { value: 2990, label: '城镇人均 2,990' },
    { value: 5980, label: '城镇两口子 5,980' },
    { value: 8000, label: '8,000' },
    { value: 15000, label: '一线中产 15,000' }
  ],
  kidsAnnualCost: [
    { value: 10000, label: '1 万/年' },
    { value: 20000, label: '2 万/年' },
    { value: 30000, label: '3 万/年' },
    { value: 50000, label: '5 万/年' },
    { value: 80000, label: '8 万/年' }
  ],
  medicalAnnual: [
    { value: 2000, label: '2,000/年' },
    { value: 5000, label: '5,000/年' },
    { value: 10000, label: '1 万/年' },
    { value: 20000, label: '2 万/年' }
  ],
  houseBuy: [
    { value: 1200000, label: '120 万' },
    { value: 3000000, label: '300 万' },
    { value: 5000000, label: '500 万' },
    { value: 7000000, label: '一线 700 万' }
  ],
  loanPrincipal: [
    { value: 500000, label: '50 万' },
    { value: 1000000, label: '100 万' },
    { value: 2000000, label: '200 万' },
    { value: 3000000, label: '300 万' }
  ],
  currentAsset: [
    { value: 1000000, label: '100 万' },
    { value: 3000000, label: '300 万' },
    { value: 6000000, label: '600 万' },
    { value: 10000000, label: '1,000 万' }
  ],
  monthlySave: [
    { value: 3000, label: '3,000' },
    { value: 5000, label: '5,000' },
    { value: 8000, label: '8,000' },
    { value: 15000, label: '15,000' },
    { value: 30000, label: '30,000' }
  ],
  realRate: [
    { value: 2, label: '2% 保守' },
    { value: 2.5, label: '2.5% 中性' },
    { value: 3, label: '3% 乐观' },
    { value: 3.5, label: '3.5%' },
    { value: 4, label: '4%' }
  ]
};

export const KIDS_COUNT_PRESETS = [
  { value: 0, label: '没有孩子' },
  { value: 1, label: '1 个' },
  { value: 2, label: '2 个' },
  { value: 3, label: '3 个及以上' }
];

export const HOUSING_MODES = [
  {
    value: 'rent',
    title: '一直租房',
    desc: '房租已经算进日常开销了，住房不额外占用资金'
  },
  {
    value: 'buy',
    title: '打算全款买',
    desc: '填全款预算，这笔钱要一次性从可投资资产里划走'
  },
  {
    value: 'mortgage',
    title: '正在还房贷',
    desc: '填剩余本金和月供，本金一次性支出、月供折现后一起计入'
  }
];

export const INFLATION_PRESETS = {
  edu: [
    { value: 0, label: '0%' },
    { value: 2, label: '2%' },
    { value: 3, label: '3%' },
    { value: 5, label: '5%' }
  ],
  med: [
    { value: 0, label: '0%' },
    { value: 3, label: '3%' },
    { value: 5, label: '5%' },
    { value: 7, label: '7%' }
  ]
};

/** 默认输入：视频里的典型例子（月开销 1.5 万、2 个孩子、一线城市 700 万）。 */
export const DEFAULT_INPUT = {
  monthlySpend: 15000,
  kidsCount: 2,
  kidsAnnualCost: 30000,
  kidsYearsLeft: 12,
  eduInflation: 3,
  medicalAnnual: 5000,
  medicalYears: 40,
  medInflation: 5,
  housingMode: 'buy',
  houseBuy: 7000000,
  loanPrincipal: 0,
  loanMonthly: 0,
  loanYears: 0,
  currentAsset: 1000000,
  monthlySave: 10000,
  realRate: 2.5,
  targetYear: 15
};
