<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useData, useRoute, withBase } from 'vitepress'

const { theme, page, site } = useData()
const route = useRoute()
const opened = ref(false)
const view = ref('topics')
const trigger = ref(null)
const panel = ref(null)
const outline = ref([])
let savedOverflow = ''

function flatten(items, depth = 0) {
  return items.flatMap(item => [{ ...item, depth }, ...flatten(item.items || [], depth + 1)])
}

const groups = computed(() => Array.isArray(theme.value.sidebar)
  ? theme.value.sidebar.map(group => ({ title: group.text, entries: flatten(group.items || []) }))
  : [])

function href(link) {
  if (/^https?:/.test(link)) return link
  return withBase(link.endsWith('/') || link.endsWith('.html') ? link : `${link}.html`)
}

function isCurrent(link) {
  return page.value.relativePath.replace(/\.md$/, '') === link?.replace(/^\//, '').replace(/\.html$/, '')
}

function readOutline() {
  outline.value = [...document.querySelectorAll('.vp-doc h2[id], .vp-doc h3[id]')].map(heading => {
    const copy = heading.cloneNode(true)
    copy.querySelectorAll('.header-anchor, .section-update').forEach(node => node.remove())
    return { id: heading.id, title: copy.textContent.trim(), nested: heading.tagName === 'H3' }
  })
}

async function open() {
  readOutline()
  savedOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  opened.value = true
  await nextTick()
  panel.value?.focus()
}

function close() {
  if (!opened.value) return
  opened.value = false
  document.body.style.overflow = savedOverflow
  trigger.value?.focus()
}

function onKeydown(event) {
  if (!opened.value) return
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    close()
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  } else if (event.key === 'Tab') {
    const controls = [...panel.value.querySelectorAll('a[href], button')]
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.value)) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.value)) {
      event.preventDefault()
      first?.focus()
    }
  }
}

watch(() => route.path, close)
onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  if (opened.value) document.body.style.overflow = savedOverflow
})
</script>

<template>
  <button ref="trigger" type="button" class="notes-menu-button" aria-label="打开笔记目录" aria-controls="notes-navigation" :aria-expanded="opened" @click="open">
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
  </button>
  <Teleport to="body">
    <div v-if="opened" class="notes-drawer-overlay" @click="close">
      <aside id="notes-navigation" ref="panel" class="notes-drawer" tabindex="-1" role="dialog" aria-modal="true" aria-label="笔记目录" @click.stop>
        <header class="drawer-header">
          <a :href="withBase('/')" @click="close">{{ site.title }}</a>
          <button type="button" aria-label="关闭笔记目录" @click="close">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div class="drawer-tabs" role="group" aria-label="选择目录">
          <button type="button" :aria-pressed="view === 'topics'" @click="view = 'topics'">全部笔记</button>
          <button type="button" :aria-pressed="view === 'page'" @click="view = 'page'">本页目录</button>
        </div>
        <nav v-if="view === 'topics'" class="drawer-content" aria-label="全部笔记">
          <a class="drawer-catalog" :href="withBase('/目录.html')" @click="close">浏览文档总目录</a>
          <section v-for="group in groups" :key="group.title" class="drawer-group">
            <h2>{{ group.title }}</h2>
            <ul>
              <li v-for="entry in group.entries" :key="entry.link || entry.text">
                <a v-if="entry.link" :href="href(entry.link)" :style="{ paddingLeft: `${12 + entry.depth * 14}px` }" :aria-current="isCurrent(entry.link) ? 'page' : undefined" @click="close">{{ entry.text }}</a>
                <span v-else class="drawer-subheading" :style="{ paddingLeft: `${12 + entry.depth * 14}px` }">{{ entry.text }}</span>
              </li>
            </ul>
          </section>
        </nav>
        <nav v-else class="drawer-content page-outline" aria-label="本页目录">
          <ul v-if="outline.length">
            <li v-for="entry in outline" :key="entry.id">
              <a :href="`#${entry.id}`" :class="{ nested: entry.nested }" @click="close">{{ entry.title }}</a>
            </li>
          </ul>
          <p v-else class="drawer-empty">本页没有章节目录，可以切换到全部笔记。</p>
        </nav>
      </aside>
    </div>
  </Teleport>
</template>
