<script setup>
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const { page, site } = useData()
const isHome = computed(() => ['首页.md', 'index.md'].includes(page.value.relativePath))
const topic = computed(() => page.value.relativePath.split('/').slice(0, -1).join(' / ') || '文档目录')
const updated = computed(() => page.value.lastUpdated
  ? new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(page.value.lastUpdated))
  : '')
</script>

<template>
  <header class="article-hero" :class="{ 'is-home': isHome }" :style="{ backgroundImage: `linear-gradient(90deg, rgba(17, 32, 48, .72), rgba(17, 32, 48, .56)), url('${withBase('/图片/电路背景.svg')}')` }">
    <div class="article-hero-inner">
      <p v-if="!isHome" class="hero-topic">{{ topic }}</p>
      <h1>{{ isHome ? site.title : page.title }}</h1>
      <p v-if="isHome" class="hero-description">记录 Cortex-M7、外设通信、实时系统、板级硬件与嵌入式 Linux。</p>
      <div v-if="isHome" class="hero-actions">
        <a :href="withBase('/目录.html')">浏览全部笔记</a>
        <a class="hero-secondary" href="https://github.com/YAN-NING-RUI/-" target="_blank" rel="noopener">GitHub 仓库</a>
      </div>
      <p v-else-if="updated" class="hero-meta">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3 2" /></svg>
        <time :datetime="new Date(page.lastUpdated).toISOString()">更新于 {{ updated }}</time>
      </p>
    </div>
  </header>
</template>
