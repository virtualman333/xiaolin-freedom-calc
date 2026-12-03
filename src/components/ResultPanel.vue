<script setup>
import { computed, ref } from 'vue';
import { projectPath } from '../lib/calc.js';
import { money, compact, yearsText } from '../lib/format.js';

const props = defineProps({
  goal: { type: Object, required: true },
  model: { type: Object, required: true },
  scenarios: { type: Array, required: true },
  sensitivity: { type: Array, required: true }
});

const tab = ref('path');
const path = computed(() => projectPath(props.model, props.goal, 30));

/* ---------- 路径图几何 ---------- */
const W = 760;
const H = 260;
const PAD = { l: 52, r: 16, t: 16, b: 28 };

const chart = computed(() => {
  const rows = path.value;
  const maxY = Math.max(props.goal.target, ...rows.map((r) => r.asset), 1) * 1.08;
  const n = rows.length - 1 || 1;
  const x = (i) => PAD.l + (i / n) * (W - PAD.l - PAD.r);
  const y = (v) => H - PAD.b - (v / maxY) * (H - PAD.t - PAD.b);

  const pts = rows.map((r, i) => `${x(i).toFixed(1)},${y(r.asset).toFixed(1)}`).join(' ');
  const contrib = rows.map((r, i) => `${x(i).toFixed(1)},${y(r.contributed).toFixed(1)}`).join(' ');
  const targetY = y(props.goal.target);
  const cross = rows.findIndex((r) => r.asset >= props.goal.target);

  const ticks = [];
  for (let k = 0; k <= 4; k++) {
    const v = (maxY / 4) * k;
    ticks.push({ v, y: y(v) });
  }
  const xTicks = rows.filter((_, i) => i % 5 === 0).map((r, i) => ({ label: r.year, x: x(i * 5) }));

  return { pts, contrib, targetY, cross, ticks, xTicks, maxY };
});
</script>

<template>
  <div class="card result-card" style="scroll-margin-top: 80px">
    <h2 style="font-size: 22px; letter-spacing: -0.02em">你的财富自由数字</h2>
    <div class="big-number">{{ money(goal.target) }}</div>
    <div class="big-sub">
      总目标 = 日常开销 {{ money(goal.daily) }} + 孩子 {{ money(goal.kids.real) }} +
      医疗 {{ money(goal.medical.real) }} + 住房 {{ money(goal.housing.real) }}
    </div>

    <!-- 分解条 -->
    <div class="split">
      <div
        class="split-seg"
        style="background: var(--accent); color: #7a5a10"
        :style="{ width: (goal.daily / goal.target) * 100 + '%' }"
      >
        {{ (goal.daily / goal.target * 100).toFixed(0) }}%
      </div>
      <div
        class="split-seg"
        style="background: var(--coral)"
        :style="{ width: (goal.kids.real / goal.target) * 100 + '%' }"
      >
        {{ goal.kids.real > 0 ? (goal.kids.real / goal.target * 100).toFixed(0) + '%' : '' }}
      </div>
      <div
        class="split-seg"
        style="background: var(--teal)"
        :style="{ width: (goal.medical.real / goal.target) * 100 + '%' }"
      >
        {{ goal.medical.real > 0 ? (goal.medical.real / goal.target * 100).toFixed(0) + '%' : '' }}
      </div>
      <div
        class="split-seg"
        style="background: var(--blue)"
        :style="{ width: (goal.housing.real / goal.target) * 100 + '%' }"
      >
        {{ goal.housing.real > 0 ? (goal.housing.real / goal.target * 100).toFixed(0) + '%' : '' }}
      </div>
    </div>

    <div class="kv-grid">
      <div class="kv">
        <div class="kv-label">现有可投资资产</div>
        <div class="kv-value">{{ money(goal.asset) }}</div>
      </div>
      <div class="kv">
        <div class="kv-label">缺口</div>
        <div class="kv-value" :class="goal.covered ? 'good' : 'warn'">
          {{ money(goal.gap, { sign: true }) }}
        </div>
      </div>
      <div class="kv">
        <div class="kv-label">还差多少被动收入</div>
        <div class="kv-value">{{ money(goal.monthlyGap) }}/月</div>
      </div>
      <div class="kv">
        <div class="kv-label">状态</div>
        <div class="kv-value">
          <span v-if="goal.covered" class="badge ok">已覆盖</span>
          <span v-else class="badge warn">还差 {{ money(goal.gap) }}</span>
        </div>
      </div>
    </div>

    <!-- 分页内容 -->
    <div style="margin-top: 28px">
      <div class="toggle-row">
        <button class="chip" :class="{ on: tab === 'path' }" @click="tab = 'path'">积累路径</button>
        <button class="chip" :class="{ on: tab === 'scenario' }" @click="tab = 'scenario'">情景对比</button>
        <button class="chip" :class="{ on: tab === 'sens' }" @click="tab = 'sens'">敏感性</button>
        <button class="chip" :class="{ on: tab === 'fire' }" @click="tab = 'fire'">不同口径</button>
      </div>
    </div>

    <!-- 路径推演 -->
    <div v-if="tab === 'path'">
      <div class="section-title">未来 30 年资产推演</div>
      <svg class="chart" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="xMidYMid meet">
        <g>
          <line
            v-for="t in chart.ticks"
            :key="'g' + t.v"
            class="chart-grid"
            :x1="PAD.l"
            :x2="W - PAD.r"
            :y1="t.y"
            :y2="t.y"
          />
          <text
            v-for="t in chart.ticks"
            :key="'l' + t.v"
            class="chart-axis"
            :x="PAD.l - 8"
            :y="t.y + 3"
            text-anchor="end"
          >
            {{ compact(t.v) }}
          </text>
          <text
            v-for="t in chart.xTicks"
            :key="t.label + t.x"
            class="chart-axis"
            :x="t.x"
            :y="H - 8"
            text-anchor="middle"
          >
            {{ t.label }}
          </text>

          <line
            class="chart-target"
            :x1="PAD.l"
            :x2="W - PAD.r"
            :y1="chart.targetY"
            :y2="chart.targetY"
            stroke="#ff7a59"
          />
          <text
            class="chart-axis"
            :x="W - PAD.r"
            :y="chart.targetY - 6"
            text-anchor="end"
            fill="#c04a26"
          >
            目标 {{ compact(goal.target) }}
          </text>

          <polyline class="chart-line" :points="chart.contrib" stroke="#c9c9c2" stroke-dasharray="4 3" />
          <polyline class="chart-line" :points="chart.pts" stroke="#1c1c1a" />

          <circle
            v-if="chart.cross >= 0"
            :cx="PAD.l + (chart.cross / (path.length - 1)) * (W - PAD.l - PAD.r)"
            :cy="chart.targetY"
            r="5"
            fill="#ff7a59"
          />
        </g>
      </svg>
      <div class="legend" style="margin-top: 8px">
        <span class="legend-item"><span class="dot" style="background: #1c1c1a"></span>资产总额</span>
        <span class="legend-item"><span class="dot" style="background: #c9c9c2"></span>累计投入</span>
        <span class="legend-item"><span class="dot" style="background: #ff7a59"></span>目标线</span>
      </div>
    </div>

    <!-- 情景对比 -->
    <div v-else-if="tab === 'scenario'">
      <div class="section-title">换一种收益率假设会怎样</div>
      <table class="tbl">
        <thead>
          <tr>
            <th>实际收益率</th>
            <th>乘数</th>
            <th>所需金额</th>
            <th>缺口</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in scenarios" :key="s.rate" :style="s.rate === model.realRate ? 'font-weight:700' : ''">
            <td>
              {{ s.rate }}%
              <span v-if="s.rate === model.realRate" class="badge ok" style="margin-left:6px">当前</span>
            </td>
            <td class="num">{{ Math.round(s.multiplier) }}×</td>
            <td class="num">{{ money(s.target) }}</td>
            <td class="num" :style="s.covered ? 'color:var(--ok)' : ''">{{ money(s.gap, { sign: true }) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="hint">
        收益率每提高 0.5 个百分点，所需金额大约下降 5%~9%。这是长期指数基金的实际回报假设，
        不是收益率越高越好 —— 更高收益往往伴随更高风险和更大回撤。
      </p>
    </div>

    <!-- 敏感性 -->
    <div v-else-if="tab === 'sens'">
      <div class="section-title">哪个变量最影响结果</div>
      <div v-if="sensitivity.length === 0" class="hint">还没有足够的输入用于分析。</div>
      <div v-for="s in sensitivity" :key="s.label" class="sens-row">
        <span>{{ s.label }}</span>
        <div class="sens-bar">
          <div
            class="sens-fill"
            :style="{
              width: Math.min(100, (s.range / Math.max(...sensitivity.map((x) => x.range), 1)) * 100) + '%'
            }"
          ></div>
        </div>
        <span class="sens-num">±{{ money(s.range) }}</span>
      </div>
      <p class="hint">
        每项输入上下浮动 20% 时，目标总额的变化幅度。排在最上面的变量，是最值得你花精力优化的。
      </p>
    </div>

    <!-- 不同口径 -->
    <div v-else>
      <div class="section-title">不同收益率口径下的同一个数</div>
      <table class="tbl">
        <thead>
          <tr>
            <th>口径</th>
            <th>依据</th>
            <th>所需金额</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>小Lin 口径</b></td>
            <td>乘数 {{ Math.round(goal.multiplier) }}×（要求本金不缩水）</td>
            <td class="num">{{ money(goal.target) }}</td>
          </tr>
          <tr>
            <td>4% 法则</td>
            <td>年开销 × 25，本金可慢慢花掉</td>
            <td class="num">{{ money(goal.fire.p4) }}</td>
          </tr>
          <tr>
            <td>3.5% 法则</td>
            <td>年开销 × 28.6</td>
            <td class="num">{{ money(goal.fire.p35) }}</td>
          </tr>
          <tr>
            <td>3% 法则</td>
            <td>年开销 × 33.3</td>
            <td class="num">{{ money(goal.fire.p3) }}</td>
          </tr>
        </tbody>
      </table>
      <p class="hint">
        4%/3.5%/3% 法则假设本金可以慢慢消耗，所以比小Lin 口径低不少。
        但它们不含孩子、医疗、住房这三块，而这三块往往是大头。
      </p>
    </div>

    <!-- 计算说明 -->
    <details>
      <summary>计算口径与假设</summary>
      <ul class="note-list">
        <li>
          <b>乘数</b>：12 ÷ 实际收益率。{{ model.realRate }}% 对应
          {{ Math.round(goal.multiplier) }} 倍，即每月开销需被动收入覆盖 {{ model.realRate }}% 的年化收益。
        </li>
        <li>
          <b>实际 vs 名义</b>：投资账户赚的是扣除通胀后的实际收益，所以所有未来支出都按「今天物价」折现计算。
          孩子与医疗的名义总额（含通胀）仅作展示参考。
        </li>
        <li>
          <b>住房</b>：{{ model.housingMode === 'rent' ? '一直租房，住房不额外占用资金。' :
            model.housingMode === 'buy' ? '全款买房，一次性占用 ' + money(goal.housing.principal) + '。' :
            '有房贷时，剩余本金 ' + money(goal.housing.principal) + ' 与未来月供现值 ' +
            money(goal.housing.pvMonthly) + ' 合计计入。只算本金会低估。' }}
        </li>
        <li>
          <b>孩子与医疗</b>：按每年支出 × 年数计算今天物价口径，不假设靠投资分红自动覆盖。
        </li>
        <li>结果为静态测算，未考虑未来收入增长、税制变化与投资波动。</li>
      </ul>
    </details>
  </div>
</template>
