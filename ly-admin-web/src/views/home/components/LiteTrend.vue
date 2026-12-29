<script setup lang="ts">
/** 弱网首页使用本地 SVG。鼠标、触摸滑动和方向键均可读取每日精确值。 */
import { useI18n } from 'vue-i18n';
const props = defineProps<{ dates: string[]; series: { name: string; values: number[] }[] }>();
const { t } = useI18n();
const index = ref(0);
watch(
  () => props.dates,
  (dates) => {
    index.value = Math.max(0, dates.length - 1);
  },
  { immediate: true },
);
const maximum = computed(() => Math.max(1, ...props.series.flatMap((s) => s.values)));
const last = computed(() => Math.max(0, props.dates.length - 1));
const x = (i: number) => (last.value ? (100 * i) / last.value : 50);
const y = (value: number) => 100 - (100 * value) / maximum.value;
const lines = computed(() => props.series.map((s) => s.values.map((v, i) => x(i) + ',' + y(v)).join(' ')));
const summary = computed(() =>
  [props.dates[index.value], ...props.series.map((s) => s.name + ' ' + (s.values[index.value] ?? 0))].join(' · '),
);
function track(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return;
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  if (!rect.width) return;
  index.value = Math.round(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) * last.value);
}
</script>

<template>
  <div v-if="!dates.length" class="h-75 flex-center text-muted">{{ t('common.empty') }}</div>
  <div v-else class="flex h-75 min-w-0 flex-col gap-4 text-xs">
    <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span class="text-ink-regular tabular-nums">{{ dates[index] }}</span>
      <span v-for="(item, i) in series" :key="item.name" class="inline-flex items-center gap-1.5 text-ink-regular">
        <i class="h-2 w-2 rounded-full" :class="i ? 'bg-danger' : 'bg-primary'" />
        {{ item.name }} <strong class="text-ink tabular-nums">{{ item.values[index] ?? 0 }}</strong>
      </span>
    </div>
    <div class="flex min-h-0 flex-1 gap-3 py-2">
      <span class="flex flex-col justify-between text-right tabular-nums text-muted">
        <span>{{ maximum }}</span><span>0</span>
      </span>
      <div class="relative mx-1 min-w-0 flex-1" @pointermove="track">
        <svg
          data-chart
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          class="absolute inset-0 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <line
            v-for="row in [0, 25, 50, 75, 100]"
            :key="row"
            x1="0"
            :y1="row"
            x2="100"
            :y2="row"
            vector-effect="non-scaling-stroke"
            stroke="var(--el-border-color-lighter)"
            stroke-dasharray="4 3"
          />
          <polygon
            v-if="last && lines[0]"
            :points="'0,100 ' + lines[0] + ' 100,100'"
            fill="var(--el-color-primary)"
            fill-opacity=".09"
          />
          <polyline
            v-for="(line, i) in lines"
            :key="i"
            :points="line"
            vector-effect="non-scaling-stroke"
            fill="none"
            stroke-width="2.5"
            stroke-linejoin="round"
            :stroke="i ? 'var(--el-color-danger)' : 'var(--el-color-primary)'"
          />
          <line
            :x1="x(index)"
            y1="0"
            :x2="x(index)"
            y2="100"
            vector-effect="non-scaling-stroke"
            stroke="var(--el-text-color-placeholder)"
            stroke-dasharray="3 4"
          />
        </svg>
        <i
          v-for="(item, i) in series"
          :key="item.name"
          class="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface"
          :class="i ? 'bg-danger' : 'bg-primary'"
          :style="{ left: x(index) + '%', top: y(item.values[index] ?? 0) + '%' }"
        />
        <input
          v-model.number="index"
          type="range"
          class="absolute inset-0 m-0 h-full w-full cursor-crosshair opacity-0"
          min="0"
          :max="dates.length - 1"
          :aria-label="series.map((s) => s.name).join(' / ')"
          :aria-valuetext="summary"
        />
      </div>
    </div>
    <div class="flex justify-between pl-4 text-muted tabular-nums">
      <span v-for="date in [...new Set([dates[0], dates[Math.floor(dates.length / 2)], dates.at(-1)])]" :key="date">{{
        date?.slice(-5)
      }}</span>
    </div>
  </div>
</template>
<style scoped>
div:has(> input:focus-visible) {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 4px;
}
</style>
