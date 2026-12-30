<script setup>
defineProps({
  title: { type: String, required: true },
  rows: { type: Array, required: true }, // { name, amount, value }, the most first
})
</script>

<template>
  <section class="box">
    <h2>{{ title }}</h2>
    <ol>
      <li v-for="{ name, amount, value } in rows" :key="name">
        <span>{{ name }}</span><span class="value">{{ value }}</span>
        <i aria-hidden="true" :style="{ '--share': amount / Math.max(1, ...rows.map((row) => row.amount)) }"></i>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.box { align-content: start; }

ol { display: grid; gap: 11px; margin: 0; padding: 0; list-style: none; }

li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 4px 12px;
  line-height: 1.3;
}

.value { color: var(--soft); font-size: 15px; }

li i {
  grid-column: 1 / -1;
  height: 5px;
  border-radius: 3px;
  background: linear-gradient(var(--action) 0 0) no-repeat 0 / calc(var(--share) * 100%) var(--line);
}
</style>
