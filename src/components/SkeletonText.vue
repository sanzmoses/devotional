<script setup>
// Grey lines as high as the text that will replace them
defineProps({
  label: { type: String, default: '' }, // what a screen reader says
  paragraphs: { type: Array, required: true }, // number of lines in each
})

const WIDTHS = [100, 94, 98, 90, 96]
const width = (line, lines) => (line === lines ? 52 : WIDTHS[line % WIDTHS.length])
</script>

<template>
  <div class="skeleton" :role="label ? 'status' : undefined">
    <span v-if="label" class="unseen">{{ label }}</span>
    <p v-for="(lines, index) in paragraphs" :key="index" aria-hidden="true">
      <i v-for="line in lines" :key="line" class="bone" :style="{ width: `${width(line, lines)}%` }"></i>
    </p>
  </div>
</template>

<style scoped>
p { display: grid; gap: 0.95em; padding: 0.475em 0; }
p + p { margin-top: 0.7em; }
.bone { height: 0.6em; }
</style>
