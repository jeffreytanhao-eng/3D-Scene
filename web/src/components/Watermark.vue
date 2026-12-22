<script setup lang="ts">
// 全局「谭谈」水印，位置与原项目一致：右上角，低透明度，不拦截交互。
</script>

<template>
  <div class="oe-watermark" aria-hidden="true">谭谈</div>
</template>

<style scoped>
.oe-watermark {
  position: fixed;
  top: calc(var(--host-top-inset, 40px) + 72px);
  right: 22px;
  z-index: 30;
  pointer-events: none;
  user-select: none;
  font-size: 18px;
  letter-spacing: 3px;
  color: #d9e9ff;
  opacity: 0.02;
  transform: rotate(-6deg);
}
</style>
