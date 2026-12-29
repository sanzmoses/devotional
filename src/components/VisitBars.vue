<script setup>
import { computed, ref, watch } from 'vue'
import { count } from '../composables/visit-stats.js'

const props = defineProps({
  title: { type: String, required: true },
  bars: { type: Array, required: true }, // { name, label, visits, more }
})

// A mouse shows a bar's numbers while it is over the bar. A finger shows them with one tap and hides them with the next.
const active = ref(null)
let isMouse = false

function enter({ pointerType }, index) {
  isMouse = pointerType === 'mouse'
  if (isMouse) active.value = index
}
function leave() {
  if (isMouse) active.value = null
}
function tap(index) {
  active.value = active.value === index && !isMouse ? null : index
}
watch(() => props.bars, () => { active.value = null })

// Round numbers for the lines behind the bars
const lines = computed(() => {
  const most = Math.max(1, ...props.bars.map(({ visits }) => visits))
  const size = 10 ** Math.floor(Math.log10(most))
  const step = [size / 5, size / 2, size, size * 2, size * 5].find((value) => value >= 1 && value % 1 === 0 && most / value <= 4) ?? 1
  return Array.from({ length: Math.ceil(most / step) }, (_, index) => (index + 1) * step)
})
const height = (visits) => `${(visits / lines.value.at(-1)) * 100}%`
const place = (index) => `${((index + 0.5) / props.bars.length) * 100}%`
</script>

<template>
  <figure>
    <figcaption><h2>{{ title }}</h2></figcaption>
    <div class="chart" aria-hidden="true" @pointerleave="leave">
      <div class="lines"><i v-for="line in lines" :key="line" :style="{ bottom: height(line) }"><b>{{ line.toLocaleString('en-US') }}</b></i></div>
      <div class="bars" :class="{ tight: bars.length > 20 }">
        <span
          v-for="(bar, index) in bars"
          :key="bar.name"
          :class="{ active: active === index }"
          @pointerenter="enter($event, index)"
          @click="tap(index)"
        ><i :style="{ height: height(bar.visits) }"></i><small v-if="bar.label">{{ bar.label }}</small></span>
      </div>
      <p v-if="bars[active]" class="tip" :style="{ '--at': place(active) }">
        <strong>{{ count(bars[active].visits, 'visit') }}</strong>
        <span>{{ bars[active].name }}</span>
        <span v-if="bars[active].more">{{ bars[active].more }}</span>
      </p>
    </div>
    <details>
      <summary>Show as a table</summary>
      <table>
        <tr v-for="bar in bars" :key="bar.name">
          <th scope="row">{{ bar.name }}</th>
          <td>{{ count(bar.visits, 'visit') }}<template v-if="bar.more">, {{ bar.more }}</template></td>
        </tr>
      </table>
    </details>
  </figure>
</template>

<style scoped>
figure { margin: 0; }

.chart {
  position: relative;
  height: 170px;
  margin: 26px 0 30px 30px;
  touch-action: pan-y;
}

.lines i {
  position: absolute;
  inset-inline: 0;
  border-top: 1px solid var(--line);
}

.lines b {
  position: absolute;
  right: calc(100% + 8px);
  color: var(--soft);
  font-size: 14px;
  font-style: normal;
  font-weight: 400;
  line-height: 1;
  transform: translateY(-50%);
}

.bars {
  position: absolute;
  inset: 0;
  display: flex;
  border-bottom: 1px solid var(--soft);
}

/* The whole column answers to a finger, not only the bar */
.bars span {
  position: relative;
  flex: 1;
  display: grid;
  align-items: end;
  justify-items: center;
}

.bars i {
  width: calc(100% - 6px);
  max-width: 24px;
  border-radius: 4px 4px 0 0;
  background: var(--action);
}

.tight i { width: calc(100% - 2px); border-radius: 3px 3px 0 0; }
.bars .active { background: color-mix(in srgb, var(--action) 12%, transparent); }

.bars small {
  position: absolute;
  top: calc(100% + 7px);
  left: 50%;
  color: var(--soft);
  font-size: 14px;
  line-height: 1.2;
  white-space: nowrap;
  transform: translateX(-50%);
}

.tip {
  position: absolute;
  bottom: calc(100% + 6px);
  left: clamp(65px, var(--at), calc(100% - 95px));
  z-index: 1;
  display: grid;
  width: max-content;
  padding: 7px 12px;
  border-radius: 10px;
  background: var(--ink);
  color: var(--bg);
  font-size: 14px;
  line-height: 1.3;
  transform: translate(-50%, 40px);
  pointer-events: none;
}

.tip strong { font-size: 16px; }

summary { width: max-content; padding: 8px 0; color: var(--action); font-size: 15px; text-decoration: underline; cursor: pointer; }

table { width: 100%; border-collapse: collapse; font-size: 15px; }
th, td { padding: 5px 0; border-bottom: 1px solid var(--line); text-align: left; }
th { font-weight: 400; }
td { text-align: right; }
</style>
