import { describe, it, expect } from 'vitest';
import { createSSRApp } from 'vue';
import { renderToString } from '@vue/server-renderer';
import App from '../src/App.vue';
import ResultPanel from '../src/components/ResultPanel.vue';
import { computeGoal } from '../src/lib/calc.js';
import { DEFAULT_INPUT } from '../src/lib/presets.js';

describe('页面结构完整性', () => {
  it('结果面板包含目标数字、分解、图表与口径说明', async () => {
    const goal = computeGoal(DEFAULT_INPUT);
    const html = await renderToString(
      createSSRApp(ResultPanel, {
        goal,
        model: DEFAULT_INPUT,
        scenarios: [],
        sensitivity: []
      })
    );

    const checks = {
      '结果标题': html.includes('你的财富自由数字'),
      '目标金额': html.includes('1512'),
      '分解说明': html.includes('日常开销') && html.includes('孩子') && html.includes('医疗') && html.includes('住房'),
      '缺口指标': html.includes('现有可投资资产') && html.includes('缺口'),
      '路径推演': html.includes('未来 30 年资产推演'),
      'SVG图表': html.includes('<svg') && html.includes('chart-line'),
      '目标线标注': html.includes('目标'),
      '计算口径说明': html.includes('计算口径与假设'),
      '实际口径说明': html.includes('实际收益率') || html.includes('乘数')
    };

    const failed = Object.entries(checks)
      .filter(([, v]) => !v)
      .map(([k]) => k);
    expect(failed, `未通过的检查: ${failed.join(', ')}`).toEqual([]);
  });

  it('首屏渲染出公式、引导与免责说明', async () => {
    const html = await renderToString(createSSRApp(App));

    const checks = {
      '主标题': html.includes('你需要多少钱'),
      '公式构成': html.includes('月开销') && html.includes('孩子') && html.includes('医疗') && html.includes('住房'),
      '乘数480': html.includes('480'),
      '开始按钮': html.includes('开始计算'),
      '免责说明': html.includes('不构成任何投资建议')
    };

    const failed = Object.entries(checks)
      .filter(([, v]) => !v)
      .map(([k]) => k);
    expect(failed, `未通过的检查: ${failed.join(', ')}`).toEqual([]);
  });

  it('源码与渲染结果中不出现任何参考站点标识', async () => {
    const goal = computeGoal(DEFAULT_INPUT);
    const html =
      (await renderToString(createSSRApp(App))) +
      (await renderToString(
        createSSRApp(ResultPanel, { goal, model: DEFAULT_INPUT, scenarios: [], sensitivity: [] })
      ));
    const forbidden = ['freedomrich', 'kuzicode', 'github.com/kuzicode', 'calc.freedomrich'];
    for (const w of forbidden) {
      expect(html.toLowerCase().includes(w.toLowerCase()), `页面出现: ${w}`).toBe(false);
    }
  });
});
