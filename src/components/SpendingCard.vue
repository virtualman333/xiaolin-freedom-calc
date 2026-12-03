<script setup>
import { ref } from 'vue';
import { PRESETS } from '../lib/presets.js';

const props = defineProps({
  modelValue: { type: Number, required: true }
});
const emit = defineEmits(['update']);

const raw = ref(String(props.modelValue ?? ''));
const invalid = ref(false);

function commit(v) {
  const n = Number(String(v).replace(/[,\s]/g, ''));
  if (String(v).trim() === '' || !Number.isFinite(n) || n < 0) {
    invalid.value = true;
    return;
  }
  invalid.value = false;
  emit('update', n);
}

function pick(v) {
  raw.value = String(v);
  commit(v);
}
</script>

<template>
  <div class="card">
    <div class="card-head">
      <span class="step-num" style="background: var(--accent); color: #7a5a10">1</span>
      <h2>理想的生活，每月花多少？</h2>
    </div>
    <p class="card-desc">含房租，不含房贷月供 —— 这是财富自由要覆盖的「日常开销」</p>

    <div class="field">
      <label class="field-label" for="spend">每月开销</label>
      <div class="input-wrap">
        <input
          id="spend"
          type="text"
          inputmode="numeric"
          :class="{ invalid }"
          :value="raw"
          placeholder="15000"
          @input="raw = $event.target.value; commit($event.target.value)"
        />
        <span class="unit">元/月</span>
      </div>
      <div class="chips">
        <button
          v-for="p in PRESETS.monthlySpend"
          :key="p.value"
          class="chip"
          :class="{ on: modelValue === p.value }"
          @click="pick(p.value)"
        >
          {{ p.label }}
        </button>
      </div>
      <p class="hint">
        按国家统计局数据，全国居民人均消费支出约 2,456 元/月，城镇居民约 2,990 元/月，
        可作为起点参考。
      </p>
    </div>
  </div>
</template>
