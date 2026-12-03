<script setup>
import { computed } from 'vue';
import { solveYears, solveMonthlyFor, projectPath } from '../lib/calc.js';
import { money, compact, yearsText } from '../lib/format.js';
import { PRESETS } from '../lib/presets.js';

const props = defineProps({
  model: { type: Object, required: true },
  goal: { type: Object, required: true }
});
const emit = defineEmits(['update']);

const years = computed(() =>
  solveYears(props.goal.target, props.model.currentAsset, props.model.monthlySave, props.model.realRate)
);

const needMonthly = computed(() =>
  solveMonthlyFor(props.goal.target, props.model.currentAsset, props.model.targetYear, props.model.realRate)
);

const path = computed(() => projectPath(props.model, props.goal, 30));

const crossIndex = computed(() => {
  const g = props.goal.target;
  for (let i = 0; i < path.value.length; i++) {
    if (path.value[i].asset >= g) return i;
  }
  return -1;
});
</script>

<template>
  <div class="card">
    <div class="card-head">
      <span class="step-num" style="background: var(--violet)">5</span>
      <h2>你现在处在什么位置？</h2>
    </div>
    <p class="card-desc">有了这些，才能算出还差多少、要多久</p>

    <div class="field">
      <label class="field-label" for="asset">现在可投资的钱</label>
      <div class="input-wrap">
        <input
          id="asset"
          type="text"
          inputmode="numeric"
          :value="model.currentAsset"
          @input="emit('update', { currentAsset: Number($event.target.value) || 0 })"
        />
        <span class="unit">元</span>
      </div>
      <div class="chips">
        <button
          v-for="p in PRESETS.currentAsset"
          :key="p.value"
          class="chip"
          :class="{ on: model.currentAsset === p.value }"
          @click="emit('update', { currentAsset: p.value })"
        >
          {{ p.label }}
        </button>
      </div>
      <p class="hint">指能拿去投资的钱，不含自住房。</p>
    </div>

    <div class="field">
      <label class="field-label" for="save">每月能存多少</label>
      <div class="input-wrap">
        <input
          id="save"
          type="text"
          inputmode="numeric"
          :value="model.monthlySave"
          @input="emit('update', { monthlySave: Number($event.target.value) || 0 })"
        />
        <span class="unit">元/月</span>
      </div>
      <div class="chips">
        <button
          v-for="p in PRESETS.monthlySave"
          :key="p.value"
          class="chip"
          :class="{ on: model.monthlySave === p.value }"
          @click="emit('update', { monthlySave: p.value })"
        >
          {{ p.label }}
        </button>
      </div>
    </div>

    <div class="field">
      <label class="field-label">实际收益率（已扣通胀）</label>
      <div class="toggle-row">
        <button
          v-for="p in PRESETS.realRate"
          :key="p.value"
          class="chip"
          :class="{ on: model.realRate === p.value }"
          @click="emit('update', { realRate: p.value })"
        >
          {{ p.label }}
        </button>
      </div>
      <p class="hint">
        乘数 = 12 ÷ 实际收益率。{{ model.realRate }}% 对应乘数
        <b>{{ Math.round(12 / model.realRate) }}</b> 倍。
      </p>
    </div>

    <div class="kv-grid">
      <div class="kv">
        <div class="kv-label">按现在的节奏，还要</div>
        <div class="kv-value">{{ yearsText(years) }}</div>
      </div>
      <div class="kv">
        <div class="kv-label">还差</div>
        <div class="kv-value" :class="goal.covered ? 'good' : 'warn'">
          {{ money(Math.max(0, goal.gap)) }}
        </div>
      </div>
      <div class="kv">
        <div class="kv-label">想在 {{ model.targetYear }} 年后达到，每月要存</div>
        <div class="kv-value">{{ money(needMonthly) }}</div>
      </div>
    </div>

    <div class="field" style="margin-top: 20px">
      <label class="field-label" for="ty">目标年限</label>
      <div class="input-wrap">
        <input
          id="ty"
          type="number"
          min="1"
          max="50"
          :value="model.targetYear"
          @input="emit('update', { targetYear: Number($event.target.value) || 1 })"
        />
        <span class="unit">年后</span>
      </div>
    </div>

    <p class="hint">
      <template v-if="crossIndex >= 0">
        按当前储蓄节奏，约 <b>{{ path[crossIndex].year }}</b> 年（
        {{ yearsText(crossIndex) }}）触达目标线。
      </template>
      <template v-else>
        30 年内按当前节奏还达不到目标，需要提高储蓄或降低目标。
      </template>
    </p>
  </div>
</template>
