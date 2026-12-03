<script setup>
import { money } from '../lib/format.js';

defineProps({
  goal: { type: Object, required: true },
  segs: { type: Array, required: true }
});
</script>

<template>
  <div class="summary">
    <div class="summary-top">
      <span class="summary-label">财富自由需要</span>
      <span class="summary-value">{{ money(goal.target) }}</span>
      <span class="summary-sub">
        乘数 {{ Math.round(goal.multiplier) }}× · 年开销 {{ money(goal.dailyAnnual) }}
      </span>
    </div>

    <div class="bar">
      <div
        v-for="s in segs"
        :key="s.key"
        class="bar-seg"
        :style="{ width: s.pct + '%', background: s.color }"
      ></div>
    </div>

    <div class="legend">
      <span v-for="s in segs" :key="s.key" class="legend-item">
        <span class="dot" :style="{ background: s.color }"></span>
        {{ s.label }}
        <b>{{ money(s.value) }}</b>
      </span>
    </div>
  </div>
</template>
