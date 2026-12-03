// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import tailwind from '@astrojs/tailwind';
import fixBaseLinks from './src/integrations/fixBaseLinks.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://everwynn.github.io/', // GitHub Pages 用户域名
  base: '/tool-hub/', // 仓库名（GitHub Pages 子路径）
  trailingSlash: 'always', // 处理 GitHub Pages 子路径路由 404

  integrations: [
    vue(),
    // global.css 已自行引入 @tailwind 三件套，关闭集成默认注入避免每页重复加载一份基础样式
    tailwind({ applyBaseStyles: false }),
    fixBaseLinks('/tool-hub/'), // 自动追加 base 前缀到内部链接
  ],

  output: 'static',

  markdown: {
    shikiConfig: {
      theme: 'github-dark',
    },
  },
});
