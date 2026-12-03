<script setup>
import { computed } from 'vue';
import { PRESETS, INFLATION_PRESETS } from '../lib/presets.js';
import { money } from '../lib/format.js';

const props = defineProps({
  model: { type: Object, required: true }
});
const emit = defineEmits(['update']);

const nominal = computed(() => {
  const { medicalAnnual: a, medicalYears: y, medInflation: g } = props.model;
  let s = 0;
  for (let t = 0; t < y; t++) s += a * Math.pow(1 + g / 100, t);
  return s;
});
</script>

<template>
  <div class="card">
    <div class="card-head">
      <span class="step-num" style="background: var(--teal)">3</span>
      <h2>医疗费要留多少？</h2>
    </div>
    <p class="card-desc">从今天起一辈子的医疗开销，一次性预留</p>

    <div class="field">
      <label class="field-label" for="med">每年医疗支出</label>
      <div class="input-wrap">
        <input
          id="med"
          type="text"
          inputmode="numeric"
          :value="model.medicalAnnual"
          @input="emit('update', { medicalAnnual: Number($event.target.value) || 0 })"
        />
        <span class="unit">元/年</span>
      </div>
      <div class="chips">
        <button
          v-for="p in PRESETS.medicalAnnual"
          :key="p.value"
          class="chip"
          :class="{ on: model.medicalAnnual === p.value }"
          @click="emit('update', { medicalAnnual: p.value })"
        >
          {{ p.label }}
        </button>
      </div>
    </div>

    <div class="field">
      <label class="field-label" for="med-years">按多少年预留？</label>
      <div class="input-wrap">
        <input
          id="med-years"
          type="number"
          min="0"
          max="80"
          :value="model.medicalYears"
          @input="emit('update', { medicalYears: Number($event.target.value) || 0 })"
        />
        <span class="unit">年</span>
      </div>
    </div>

    <div class="field">
      <label class="field-label">医疗成本年通胀</label>
      <div class="toggle-row">
        <button
          v-for="p in INFLATION_PRESETS.med"
          :key="p.value"
          class="chip"
          :class="{ on: model.medInflation === p.value }"
          @click="emit('update', { medInflation: p.value })"
        >
          {{ p.label }}
        </button>
      </div>
      <p class="hint">
        医疗通胀通常跑赢 CPI。名义总额约 <b>{{ money(nominal) }}</b>，
        按今天物价折算为 <b>{{ money(model.medicalAnnual * model.medicalYears) }}</b>，
        计算目标用后者。
      </p>
    </div>
  </div>
</template>
