<script setup lang="ts">
/**
 * Watermark 水印（防截图溯源 / 内网标识）。
 * 模块职责：给容器铺一层不可选中、不影响交互的水印文字。用 SVG data-URI 作
 * background 而非绝对定位 DOM 层：DOM 层会拦截鼠标事件（按钮点不动），
 * 且大量重复节点拖慢渲染；background 零事件干扰、零布局影响。
 *
 * 依赖内容变化才重新生成：config 变了直接换 background，不做 diff。
 */
defineOptions({ name: 'Watermark' });

interface Props {
  /** 水印文字（多行用数组，或逗号分隔字符串） */
  text?: string | string[];
  /** 字号 */
  fontSize?: number;
  /** 文字颜色 */
  color?: string;
  /** 旋转角度 */
  rotate?: number;
  /** 水印密度（间距 px） */
  gap?: number;
  /** 不透明度 0~1 */
  opacity?: number;
  /** 是否铺满整个视口（fixed）而非父容器（absolute，需父级 position: relative） */
  fullscreen?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  text: '内部资料',
  fontSize: 14,
  color: 'rgba(128, 128, 128, 0.18)',
  rotate: -22,
  gap: 120,
  opacity: 1,
  fullscreen: false,
});

/** 文字行。 */
const lines = computed<string[]>(() => (Array.isArray(props.text) ? props.text : String(props.text).split(',')));

/**
 * 生成 SVG data-URI。
 * text 需做 XML 转义（& < > " '），否则水印含特殊字符时 background 直接失效。
 */
const watermarkUrl = computed(() => {
  const cell = Math.max(props.gap, 60);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${cell * 0.6}">
  <text
    x="50%"
    y="50%"
    dominant-baseline="middle"
    text-anchor="middle"
    font-size="${props.fontSize}"
    font-family="sans-serif"
    fill="${escapeXml(props.color)}"
    transform="rotate(${props.rotate} ${cell / 2} ${cell * 0.3})"
  >${lines.value.map(escapeXml).join(' ')}</text>
</svg>`.replace(/\n\s*/g, ' ');
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
});

/** XML 属性 / 文本转义（& 必须最先替换，否则会把后续生成的实体二次转义）。 */
function escapeXml(value: string): string {
  // & 必须最先替换，否则会把后续生成的实体二次转义
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
</script>

<template>
  <div class="watermark-wrapper" :class="{ 'is-fullscreen': fullscreen }">
    <!-- 内容区 -->
    <slot />

    <!-- 水印层：pointer-events: none 兜底（background 本就不拦事件，
         这一行是防调用方把样式覆盖掉的保险） -->
    <div class="watermark" :style="{ backgroundImage: watermarkUrl, opacity }" aria-hidden="true" />
  </div>
</template>

<style scoped>
.watermark-wrapper {
  position: relative;
  overflow: hidden;
}

.watermark-wrapper.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 999;
  pointer-events: none;
}

.watermark {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-repeat: repeat;
}
</style>
