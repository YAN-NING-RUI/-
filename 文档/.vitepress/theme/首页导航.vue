<script setup>
import { withBase } from 'vitepress'

const topics = [
  { name: '固件基础', detail: '寄存器、存储映射、Cache 与 Cortex-M7 汇编' },
  { name: '外设通信', detail: 'FDCAN 网关、收发中断、I²C 驱动与故障排查' },
  { name: '实时系统', detail: '线程创建、任务调度、内存排查与独立看门狗' },
  { name: '硬件设计', detail: '隔离采样、滤波、供电与差分输出' },
  { name: '嵌入式Linux', detail: 'C 语言构建、静态与动态链接、共享库排查' },
  { name: 'CAN网关项目实际遇到问题的笔记', detail: '实际现象、波形证据、排查过程与处理结果' }
]

const reading = [
  { title: 'STM32H743 存储映射', detail: '变量放在哪，读写经过哪里？', route: '/固件基础/STM32H743存储映射.html' },
  { title: 'FDCAN 网关导读', detail: '怎样从回环测试走到双路转发？', route: '/外设通信/FDCAN网关/工程导读.html' },
  { title: 'FreeRTOS 任务与内存排查', detail: '调度器启动后，任务为何没有运行？', route: '/实时系统/FreeRTOS任务与内存排查.html' },
  { title: 'Linux C 语言构建与链接', detail: '头文件、目标文件和库怎样配合？', route: '/嵌入式Linux/C语言头文件与构建流程.html' }
]
</script>

<template>
  <div class="notes-overview">
    <section aria-labelledby="按专题阅读">
      <div class="home-section-heading">
        <h2 id="按专题阅读">按专题阅读</h2>
        <a :href="withBase('/目录.html')">查看总目录</a>
      </div>
      <div class="topic-grid">
        <a v-for="topic in topics" :key="topic.name" class="topic-card" :href="withBase('/目录.html') + '#' + topic.name.toLowerCase()">
          <h3>{{ topic.name }}</h3>
          <p>{{ topic.detail }}</p>
        </a>
      </div>
    </section>

    <section class="home-reading" aria-labelledby="从手头的问题开始">
      <h2 id="从手头的问题开始">从手头的问题开始</h2>
      <div class="reading-list">
        <a v-for="entry in reading" :key="entry.route" class="reading-entry" :href="withBase(entry.route)">
          <span>{{ entry.detail }}</span>
          <strong>{{ entry.title }}</strong>
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.notes-overview a { text-decoration: none; }
.home-section-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
.home-section-heading h2, .home-reading h2 { margin: 0; padding: 0; border: 0; font-size: 23px; font-weight: 600; }
.home-section-heading > a { font-size: 14px; white-space: nowrap; }
.topic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.topic-card { display: block; padding: 21px 23px; border: 1px solid var(--vp-c-divider); border-radius: 5px; background: var(--notes-paper); transition: border-color .15s, background .15s; }
.topic-card h3 { margin: 0 0 8px; font-size: 18px; line-height: 1.6; font-weight: 600; color: var(--notes-ink); }
.topic-card p { margin: 0; color: var(--notes-muted); font-size: 14px; line-height: 1.8; }
.topic-card:hover { border-color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
.topic-card:hover h3 { color: var(--vp-c-brand-1); }
.home-reading { margin-top: 34px; padding-top: 28px; border-top: 1px solid var(--vp-c-divider); }
.reading-list { margin-top: 12px; }
.reading-entry { display: flex; justify-content: space-between; align-items: center; gap: 20px; padding: 18px 0; border-bottom: 1px solid var(--vp-c-divider); }
.reading-entry:last-child { border-bottom: 0; padding-bottom: 0; }
.reading-entry > span { color: var(--notes-muted); font-size: 15px; }
.reading-entry strong { color: var(--vp-c-brand-1); font-size: 15px; font-weight: 500; text-align: right; }
.reading-entry:hover strong { text-decoration: underline; text-underline-offset: 4px; }
@media (max-width: 767px) {
  .topic-grid { grid-template-columns: 1fr; gap: 12px; }
  .topic-card { padding: 16px 18px; }
  .home-section-heading h2, .home-reading h2 { font-size: 21px; }
  .reading-entry { align-items: flex-start; flex-direction: column; gap: 4px; padding: 16px 0; }
  .reading-entry strong { text-align: left; }
}
@media (prefers-reduced-motion: reduce) { .topic-card { transition: none; } }
</style>
