<script setup>
import { computed } from 'vue';
import { PRESETS, HOUSING_MODES } from '../lib/presets.js';
import { money } from '../lib/format.js';

const props = defineProps({
  model: { type: Object, required: true }
});
const emit = defineEmits(['update']);

const pvMonthly = computed(() => {
  const { loanMonthly: m, loanYears: y, realRate: r } = props.model;
  if (!m || !y) return 0;
  const i = r / 100;
  const annuity = Math.abs(i) < 1e-12 ? y : (1 - Math.pow(1 + i, -y)) / i;
  return m * 12 * annuity;
});
</script>

<template>
  <div class="card">
    <div class="card-head">
      <span class="step-num" style="background: var(--blue)">4</span>
      <h2>住房怎么打算？</h2>
    </div>
    <p class="card-desc">买房要占用一笔大钱，这笔钱不能拿去投资</p>

    <div class="options cols-3">
      <button
        v-for="m in HOUSING_MODES"
        :key="m.value"
        class="option"
        :class="{ on: model.housingMode === m.value }"
        @click="emit('update', { housingMode: m.value })"
      >
        <div class="option-title">{{ m.title }}</div>
        <div class="option-desc">{{ m.desc }}</div>
      </button>
    </div>

    <template v-if="model.housingMode === 'buy'">
      <div class="field">
        <label class="field-label" for="buy">全款预算</label>
        <div class="input-wrap">
          <input
            id="buy"
            type="text"
            inputmode="numeric"
            :value="model.houseBuy"
            @input="emit('update', { houseBuy: Number($event.target.value) || 0 })"
          />
          <span class="unit">元</span>
        </div>
        <div class="chips">
          <button
            v-for="p in PRESETS.houseBuy"
            :key="p.value"
            class="chip"
            :class="{ on: model.houseBuy === p.value }"
            @click="emit('update', { houseBuy: p.value })"
          >
            {{ p.label }}
          </button>
        </div>
      </div>
    </template>

    <template v-if="model.housingMode === 'mortgage'">
      <div class="field">
        <label class="field-label" for="loan-p">剩余本金</label>
        <div class="input-wrap">
          <input
            id="loan-p"
            type="text"
            inputmode="numeric"
            :value="model.loanPrincipal"
            @input="emit('update', { loanPrincipal: Number($event.target.value) || 0 })"
          />
          <span class="unit">元</span>
        </div>
        <div class="chips">
          <button
            v-for="p in PRESETS.loanPrincipal"
            :key="p.value"
            class="chip"
            :class="{ on: model.loanPrincipal === p.value }"
            @click="emit('update', { loanPrincipal: p.value })"
          >
            {{ p.label }}
          </button>
        </div>
        <p class="hint">银行 App 的房贷详情里可以查到「剩余本金」。</p>
      </div>

      <div class="field">
        <label class="field-label" for="loan-m">每月还多少</label>
        <div class="input-wrap">
          <input
            id="loan-m"
            type="text"
            inputmode="numeric"
            :value="model.loanMonthly"
            @input="emit('update', { loanMonthly: Number($event.target.value) || 0 })"
          />
          <span class="unit">元/月</span>
        </div>
      </div>

      <div class="field">
        <label class="field-label" for="loan-y">还要还几年</label>
        <div class="input-wrap">
          <input
            id="loan-y"
            type="number"
            min="0"
            max="40"
            :value="model.loanYears"
            @input="emit('update', { loanYears: Number($event.target.value) || 0 })"
          />
          <span class="unit">年</span>
        </div>
        <p class="hint">
          这部分很关键：除了 <b>{{ money(model.loanPrincipal) }}</b> 的剩余本金，
          未来还要还的月供折现后约 <b>{{ money(pvMonthly) }}</b>，
          合计占用 <b>{{ money(model.loanPrincipal + pvMonthly) }}</b>。
          只算本金会低估不少。
        </p>
      </div>
    </template>
  </div>
</template>
