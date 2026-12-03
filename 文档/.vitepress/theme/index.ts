import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import ArticleTools from './文章工具栏.vue'
import ArticleHero from './文章页眉.vue'
import SiteNavigation from './侧栏导航.vue'
import './站点样式.css'

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, {
    'layout-top': () => h(SiteNavigation),
    'doc-top': () => h(ArticleHero),
    'doc-before': () => h(ArticleTools)
  })
}
