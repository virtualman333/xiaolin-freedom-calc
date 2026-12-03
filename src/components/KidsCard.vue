<script setup>
import { computed, ref } from 'vue';
import { PRESETS, KIDS_COUNT_PRESETS, INFLATION_PRESETS } from '../lib/presets.js';
import { money } from '../lib/format.js';

const props = defineProps({
  model: { type: Object, required: true }
});
const emit = defineEmits(['update']);

const annual = ref(String(props.model.kidsAnnualCost ?? ''));
const invalid = ref(false);

function commitAnnual(v) {
  const n = Number(String(v).replace(/[,\s]/g, ''));
  if (String(v).trim() === '' || !Number.isFinite(n) || n < 0) {
    invalid.value = true;
    return;
  }
  invalid.value = false;
  emit('update', { kidsAnnualCost: n });
}

const nominalTotal = computed(() => {
  const { kidsAnnualCost: a, kidsYearsLeft: y, eduInflation: g, kidsCount: c } = props.model;
  if (!c || !y) return 0;
  let s = 0;
  for (let t = 0; t < y; t++) s += a * Math.pow(1 + g / 100, t);
  return s * c;
});
</script>

<template>
  <div class="card">
    <div class="card-head">
      <span class="step-num" style="background: var(--coral)">2</span>
      <h2>孩子要准备多少教育费？</h2>
    </div>
    <p class="card-desc">从今天起到孩子独立，每年要花多少教育费</p>

    <div class="field">
      <label class="field-label">有几个孩子需要准备？</label>
      <div class="toggle-row">
        <button
          v-for="k in KIDS_COUNT_PRESETS"
          :key="k.value"
          class="chip"
          :class="{ on: model.kidsCount === k.value }"
          @click="emit('update', { kidsCount: k.value })"
        >
          {{ k.label }}
        </button>
      </div>
    </div>

    <template v-if="model.kidsCount > 0">
      <div class="field">
        <label class="field-label" for="kids">每个孩子每年教育费</label>
        <div class="input-wrap">
          <input
            id="kids"
            type="text"
            inputmode="numeric"
            :class="{ invalid }"
            :value="annual"
            placeholder="30000"
            @input="annual = $event.target.value; commitAnnual($event.target.value)"
          />
          <span class="unit">元/年</span>
        </div>
        <div class="chips">
          <button
            v-for="p in PRESETS.kidsAnnualCost"
            :key="p.value"
            class="chip"
            :class="{ on: model.kidsAnnualCost === p.value }"
            @click="annual = String(p.value); commitAnnual(p.value)"
          >
            {{ p.label }}
          </button>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="kids-years">还要养几年？</label>
        <div class="input-wrap">
          <input
            id="kids-years"
            type="number"
            min="0"
            max="30"
            :value="model.kidsYearsLeft"
            @input="emit('update', { kidsYearsLeft: Number($event.target.value) || 0 })"
          />
          <span class="unit">年</span>
        </div>
      </div>

      <div class="field">
        <label class="field-label">教育成本年通胀</label>
        <div class="toggle-row">
          <button
            v-for="p in INFLATION_PRESETS.edu"
            :key="p.value"
            class="chip"
            :class="{ on: model.eduInflation === p.value }"
            @click="emit('update', { eduInflation: p.value })"
          >
            {{ p.label }}
          </button>
        </div>
        <p class="hint">
          按 {{ model.eduInflation }}% 通胀，到孩子独立时名义支出约
          <b>{{ money(nominalTotal) }}</b>（按今天物价算是
          {{ money(model.kidsAnnualCost * model.kidsYearsLeft * model.kidsCount) }}）。
          计算目标时用后者 —— 你的投资账户赚的是实际收益，支出也要按今天物价折算。
        </p>
      </div>
    </template>
  </div>
</template>
