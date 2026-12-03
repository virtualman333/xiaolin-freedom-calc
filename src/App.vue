<script setup>
import { computed, ref, watch, onMounted } from 'vue';
import {
  computeGoal,
  solveYears,
  solveMonthlyFor,
  projectPath,
  scenarios,
  sensitivity
} from './lib/calc.js';
import { DEFAULT_INPUT, PRESETS, KIDS_COUNT_PRESETS, HOUSING_MODES, INFLATION_PRESETS } from './lib/presets.js';
import { money, compact, yearsText, pct } from './lib/format.js';
import SummaryBar from './components/SummaryBar.vue';
import SpendingCard from './components/SpendingCard.vue';
import KidsCard from './components/KidsCard.vue';
import MedicalCard from './components/MedicalCard.vue';
import HousingCard from './components/HousingCard.vue';
import ResultPanel from './components/ResultPanel.vue';
import PlanPanel from './components/PlanPanel.vue';

const STORAGE_KEY = 'xiaolin-freedom-calc:v1';

const inp = ref({ ...DEFAULT_INPUT });
const started = ref(false);
const showResult = ref(false);

const goal = computed(() => computeGoal(inp.value));

const segs = computed(() => {
  const g = goal.value;
  const total = g.target || 1;
  return [
    { key: 'daily', label: '日常开销', value: g.daily, color: 'var(--accent)', text: '#7a5a10' },
    { key: 'kids', label: '孩子教育', value: g.kids.real, color: 'var(--coral)', text: '#fff' },
    { key: 'medical', label: '医疗储备', value: g.medical.real, color: 'var(--teal)', text: '#fff' },
    { key: 'housing', label: '住房占用', value: g.housing.real, color: 'var(--blue)', text: '#fff' }
  ].map((s) => ({ ...s, pct: (s.value / total) * 100 }));
});

function update(patch) {
  inp.value = { ...inp.value, ...patch };
}

function applyPreset(key, value) {
  update({ [key]: value });
}

function resetAll() {
  inp.value = { ...DEFAULT_INPUT };
  started.value = false;
  showResult.value = false;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    /* 忽略存储异常 */
  }
}

function scrollToResult() {
  showResult.value = true;
  requestAnimationFrame(() => {
    document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

// 本地存档：刷新不丢数据
watch(
  inp,
  (v) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
    } catch (e) {
      /* 忽略存储异常 */
    }
  },
  { deep: true }
);

onMounted(() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      inp.value = { ...DEFAULT_INPUT, ...saved };
      started.value = true;
    }
  } catch (e) {
    /* 忽略解析异常 */
  }
});
</script>

<template>
  <div>
    <header class="topbar">
      <div class="topbar-inner">
        <div class="logo">
          <span class="logo-mark"></span>
          <span>小Lin 财富自由计算器</span>
        </div>
        <div class="topbar-spacer"></div>
        <button class="ghost-btn" @click="resetAll">重置</button>
      </div>
    </header>

    <main class="wrap">
      <!-- 首屏 -->
      <section v-if="!started" class="hero">
        <h1>你需要多少钱，<br />才能财富自由？</h1>
        <div class="formula">
          <span class="term term-living">{{ Math.round(goal.multiplier) || 480 }} × 月开销</span>
          <span class="op">+</span>
          <span class="term term-kids">孩子</span>
          <span class="op">+</span>
          <span class="term term-medical">医疗</span>
          <span class="op">+</span>
          <span class="term term-house">住房</span>
        </div>
        <p class="lead">填几个数，算出你自己的数</p>
        <div class="btn-row">
          <button class="btn primary" @click="started = true">开始计算</button>
          <button class="btn ghost" @click="applyPreset('monthlySpend', 15000); started = true">
            看一个例子
          </button>
        </div>
      </section>

      <!-- 计算区 -->
      <template v-if="started">
        <SummaryBar :goal="goal" :segs="segs" />

        <SpendingCard :model-value="inp.monthlySpend" @update="update({ monthlySpend: $event })" />
        <KidsCard :model="inp" @update="update" />
        <MedicalCard :model="inp" @update="update" />
        <HousingCard :model="inp" @update="update" />

        <PlanPanel :model="inp" :goal="goal" @update="update" />

        <div class="btn-row" style="margin: 26px 0 34px">
          <button class="btn primary" @click="scrollToResult">查看完整结果</button>
        </div>

        <ResultPanel
          v-if="showResult"
          id="result"
          :goal="goal"
          :model="inp"
          :scenarios="scenarios(inp, goal)"
          :sensitivity="sensitivity(inp, goal)"
        />
      </template>

      <footer class="footer">
        计算结果基于你输入的假设，不构成任何投资建议。<br />
        收益率已按扣除通胀后的实际口径计算；医疗与教育支出已按通胀校正。
      </footer>
    </main>
  </div>
</template>
