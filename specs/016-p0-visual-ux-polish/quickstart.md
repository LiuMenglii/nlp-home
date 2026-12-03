# Quickstart Validation Guide: 课题组主页 P0 视觉美化与核心浏览体验升级

**Branch**: `016-p0-visual-ux-polish` | **Date**: 2026-12-03  
**References**: [spec.md](./spec.md) · [plan.md](./plan.md) · [research.md](./research.md) · [data-model.md](./data-model.md) · [ui-layout-contracts.md](./contracts/ui-layout-contracts.md)

本指南给出可执行的端到端验收步骤，用于证明所有 P0 需求（FR-001–FR-018、SC-001–SC-010）及 Constitution VI 九档视口无布局破损门禁均已通过。

---

## 1. 前置条件

- Node.js ≥ 22（仓库当前环境为 v26，CI 为 Node 22），已安装依赖（`npm ci`）。
- 本机命令在仓库根目录 `/home/photon/workspace/nlp-home` 执行；若沙盒限制写入 `~/.config/astro`，前置 `ASTRO_TELEMETRY_DISABLED=1`。
- 浏览器布局验收使用真实 Chromium 渲染（页面缩放 100%）。

---

## 2. 静态检查、构建与自动化单元测试（SC-010）

```bash
# 1. 类型与内容 schema / 画廊 5 MB 校验（CI 门禁）
ASTRO_TELEMETRY_DISABLED=1 npm run check

# 2. 运行全部单元测试（既有 27 条新闻控件测试 + 新增 p0-polish 单测）
npm test

# 3. 完整静态构建（含 Astro build-time 720px WebP 缩略图派生与新闻控件预校验）
ASTRO_TELEMETRY_DISABLED=1 npm run build
```

**预期结果**：
- `astro check`：0 errors、0 warnings、0 hints；
- `npm test`：全部测试通过（含 `isNavItemActive` 对 `/nlp-home` 与 `/` 双形态覆盖、`estimateReadingMinutes`、`sortNewsEntries`、`sortPublications`、`assertGalleryImageSize` 边界与 `> 5 MB` 超限拒收负向测试、仓库画廊源图 ≤ 5 MB 与占位 SVG 清理验证）；
- `astro build`：全部静态页面与 `_astro/*.webp` 缩略图构建成功。

---

## 3. 画廊 5 MB 源图约束与首屏缩略图降幅核查（FR-012, SC-004）

```bash
# 1. 核查仓库全部画廊源图单张 ≤ 5 MB（5,242,880 B）
node -e "
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const root = 'content/gallery';
let total = 0, oversized = [];
for (const d of readdirSync(root).sort()) {
  for (const f of readdirSync(join(root, d)).filter(x => /\.(jpg|jpeg|png|webp)$/i.test(x))) {
    const bytes = statSync(join(root, d, f)).size;
    total += bytes;
    if (bytes > 5 * 1024 * 1024) oversized.push({ d, f, bytes });
    console.log(d, f, Math.round(bytes / 1024) + ' KB');
  }
}
console.log({ totalKB: Math.round(total / 1024), oversized });
"

# 2. 核查构建后首页 HTML 中画廊 <img> 引用的缩略图总体积 vs 原图总体积
node -e "
import { readFileSync, statSync } from 'node:fs';
const html = readFileSync('dist/index.html', 'utf8');
const srcs = [...html.matchAll(/class=\"gallery-media\"[\s\S]*?<img[^>]+src=\"\/nlp-home\/([^\"]+)\"/g)].map(m => m[1]);
const total = srcs.reduce((sum, rel) => sum + statSync('dist/' + rel).size, 0);
console.log({ thumbCount: srcs.length, thumbTotalKB: Math.round(total / 1024), allWebp: srcs.every(s => s.endsWith('.webp')) });
"
```

**预期结果**：
- `oversized` 为空数组；
- `thumbCount === 12`、`allWebp === true`、`thumbTotalKB` 约 550–700 KB（相比原 3,115 KB 降幅 ≥ 65%，预期 ~80%）。

---

## 4. 教师占位头像与静态 HTML 降级核查（FR-005–FR-009, FR-013–FR-015, FR-018）

```bash
# 1. 核查 4 个占位 SVG 不再包含 "Photo coming soon"、双层描边或多余 role="img"
grep -rn 'Photo coming soon\|stroke="#cfe1ee"\|role="img"' content/teachers/*/*.svg || echo "OK: clean placeholder SVGs"

# 2. 核查静态 HTML 输出（不执行任何浏览器脚本）
node -e "
import { readFileSync } from 'node:fs';
const home = readFileSync('dist/index.html', 'utf8');
const team = readFileSync('dist/team/index.html', 'utf8');
const longNews = readFileSync('dist/news/self-taught-rlvr-2026/index.html', 'utf8');
const shortNews = readFileSync('dist/news/acl-2025-spc-award/index.html', 'utf8');
console.log({
  homePhd: (home.match(/PhD Advisor/g) || []).length,
  homeMaster: (home.match(/Master&#39;s Advisor|Master's Advisor/g) || []).length,
  teamPhd: (team.match(/PhD Advisor/g) || []).length,
  teamMaster: (team.match(/Master&#39;s Advisor|Master's Advisor/g) || []).length,
  teamTbdPlaceholders: (team.match(/direction-tag--placeholder/g) || []).length,
  longNewsHasToc: longNews.includes('Contents'),
  longNewsHasReadTime: /\d+ min read/.test(longNews),
  longNewsHasLangZh: /class=\"news-body\"[^>]*lang=\"zh-CN\"|lang=\"zh-CN\"[^>]*class=\"news-body\"/.test(longNews) && !/<article[^>]*lang=\"zh-CN\"/.test(longNews),
  longNewsHasOlder: longNews.includes('Older'),
  shortNewsHasToc: shortNews.includes('Contents'),
  longNewsNavActive: /href=\"\/nlp-home\/news\/\"[^>]*aria-current=\"page\"/.test(longNews),
  shortNewsNavActive: /href=\"\/nlp-home\/news\/\"[^>]*aria-current=\"page\"/.test(shortNews),
  galleryUsesLinks: /<a[^>]*class=\"gallery-item\"[^>]*href=/.test(home),
});
"
```

**预期结果**：
- `homePhd: 1, homeMaster: 3, teamPhd: 1, teamMaster: 3`、`teamTbdPlaceholders === 25`；
- `longNewsHasToc: true, longNewsHasReadTime: true, longNewsHasLangZh: true, longNewsHasOlder: true, shortNewsHasToc: false`；
- `longNewsNavActive: true, shortNewsNavActive: true, galleryUsesLinks: true`。

---

## 5. 本地预览与真实浏览器端到端验收（SC-001–SC-009, Constitution VI）

```bash
ASTRO_TELEMETRY_DISABLED=1 npm run preview
# 访问 http://localhost:4321/nlp-home/
```

### 5.1 功能与交互验收清单

1. **首页通栏 Hero、视觉层次与标题统一（US1 / SC-001）**：
   - 在 `1280px` / `1440px` / `1920px` 打开 `/nlp-home/`，测量 `.hero` 左右边界与 `0` / `document.documentElement.clientWidth` 偏差 ≤ 1px，顶边与 `.site-header` 底边齐平（无错位缝隙），`.hero-inner` 左右边距与下方 `.section` 一致。
   - 向下滚动确认顶栏半透明清晰可读；桌面鼠标移入教师名片有克制边框与投影反馈，静态 Join Us 卡片无浮起阴影。
2. **全站顶栏横向零位移与短页页脚贴底（US1 / SC-002 / SC-009）**：
   - 在 `1280px`、`1440px`、`1920px` 连续访问 `/`、`/news/`、`/news/self-taught-rlvr-2026/`、`/news/acl-2025-spc-award/`、`/team/`、`/publications/`：
     - `.brand` 与 4 个导航项 `<a>` 的 `left` / `right` 跨页最大偏差 ≤ 1px；
     - 全部新闻详情页仅 `News` 处于 `aria-current="page"`；
     - 短页面（`/news/`、短篇新闻详情页）的 `.site-footer` 底缘紧贴视口底部（偏差 ≤ 1px）。
3. **新闻长文阅读与静态目录（US2 / SC-003）**：
   - 在 `1280px` / `1440px` 打开 `/nlp-home/news/self-taught-rlvr-2026/`：主栏宽度 `760px–820px`、右侧 `Contents` 吸顶可见、点击全部 5 个二级目录项跳转后 `h2Rect.top >= headerRect.bottom`、文末 `← Newer` / `Older →` 与 `← All news` 正常；
   - 在 `375px` / `768px` / `1024px` 确认正文顶部出现默认收起的 `Contents` 折叠卡片，展开跳转不遮挡标题；
   - 打开短篇新闻 `/nlp-home/news/acl-2025-spc-award/` 确认不渲染目录且正文居中。
4. **Gallery 常驻图注、按需加载与灯箱翻页（US3 / SC-004 / SC-005）**：
   - 清空缓存打开 `/nlp-home/`（不点击任何照片），Network 面板确认仅加载 `.webp` 缩略图，未发起原始 `.jpg` 请求；
   - 桌面与移动端均无需悬停即可完整阅读全部 12 张照片下方图注，照片零遮挡、文字无截断；
   - 点击第 1 张打开灯箱，验证大图、图注、日期与 `1 / 12` 正确显示；切至第 2 张（无 `date`）验证日期隐藏无多余分隔符；使用按钮与 `ArrowLeft`/`ArrowRight` 验证首尾循环（`1 ↔ 12`）；弱网节流下连续切图验证先显缩略图不出现旧图配新文；在 `375px` 手机视口验证翻页按钮位于底部控制栏且尺寸 `≥ 44×44px` 不遮挡合照。
5. **Team 导师徽标、占位头像与学生 `TBD` 弱化（US4 / SC-006 / SC-007）**：
   - 首页与 `/nlp-home/team/` 正确显示 1 位 `PhD Advisor` 与 3 位 `Master's Advisor`，4 个占位头像无双层框与 `"Photo coming soon"`；
   - `320px` / `375px` 下姓名独占一行、职称与徽标自然换行不溢出；
   - 31 位学生中 `TBD` 呈弱化虚线样式、真实方向保持浅蓝实心样式，双栏与三轨对齐零回归。

### 5.2 九档视口无布局破损门禁（SC-008, Constitution VI）

在 **9 档视口**（`320px`、`375px`、`480px`、`576px`、`768px`、`1024px`、`1280px`、`1440px`、`1920px`）下检查 **6 个页面**（`/`、`/news/`、`/news/self-taught-rlvr-2026/`、`/news/acl-2025-spc-award/`、`/team/`、`/publications/`），确认：
- 页面级容器无 `overflow-x: hidden / clip`；
- `document.documentElement.scrollWidth <= window.innerWidth` 且逐元素 `getBoundingClientRect()` 无越界溢出；
- 无元素重叠、无意外截断、无非预期换行；
- `/publications/` 在 `<768px` 各档以及 `325px`、`452px` 折行边界处，实测 `.site-header` 高度与吸顶年份标题无重叠或错位。

### 5.3 无脚本降级核查（Edge Cases）

禁用 JavaScript 后刷新首页、新闻详情长文与 Team 页，确认：
- 通栏 Hero、顶栏导航高亮、短页页脚贴底、静态目录（含移动端 `<details>` 展开与锚点跳转）、`Newer`/`Older` 链接、Gallery 缩略图与常驻图注、点击缩略图直接打开原图链接、导师招生徽标、学生 `TBD` 弱化均正常工作。
