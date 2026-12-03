# UI & Component Contracts: 课题组主页 P0 视觉美化与核心浏览体验升级

**Branch**: `016-p0-visual-ux-polish` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

本站点为纯静态 Astro 站点，不暴露后端 API。本契约定义各核心页面布局、共享组件接口、纯函数契约、跨视口几何不变量与 CI 质量门禁，作为实施与验证的统一依据。

---

## 1. 全站外壳、顶栏与通栏 Hero 契约（`BaseLayout.astro` / `Navbar.astro` / `Hero.astro` / `global.css`）

### 1.1 `BaseLayout.astro` 插槽契约

```astro
interface Props {
  title: string;
  description?: string;
}
```

- 命名插槽 `<slot name="head" />`：页面级 `<head>` 附加资源，保持不变。
- 新增可选命名插槽 `<slot name="hero" />`：位于 `<main class="site-main">` 内、`.container` 之前，供首页挂载通栏 `<Hero slot="hero" />`；未传入时无多余空节点或外边距。
- 默认插槽 `<slot />`：位于 `<main class="site-main"><div class="container">...</div></main>` 内。
- 全站页面 `<title>` 分隔符统一使用 `·`（含首页 `${site.groupName} · ${site.instituteZh}`）。

### 1.2 全站顶栏横向零位移与页脚贴底不变量（FR-003, FR-017, SC-009）

- `html` 声明 `scrollbar-gutter: stable;`；严禁在 `html`、`body`、`.site-main` 或 `.container` 上设置 `overflow-x: hidden` 或 `overflow-x: clip`（Constitution VI）。
- `body` 声明 `min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;`，`.site-main` 声明 `flex: 1 0 auto;`：
  - 内容不足一屏的页面（如 `/news/`、短篇新闻详情页），`.site-footer` 底缘 MUST 紧贴视口底缘（`|footerRect.bottom - window.innerHeight| <= 1px`）。
  - 内容超过一屏的页面，`.site-footer` 自然位于文档末尾且保持 `margin-top: 72px`。
- `.site-header` 保持 `position: sticky; top: 0; z-index: 10; border-bottom: 1px solid var(--line);`，背景为半透明毛玻璃 `rgb(255 255 255 / 0.88)` + `backdrop-filter: blur(10px)`。
- `.nav-list a` 采用单格 `display: inline-grid; place-items: center;`，将可见文本 `<span>` 与零高度粗体 `::after` 叠在 `grid-area: 1 / 1`：
  - 在桌面端（1280px / 1440px / 1920px）切换 `/`、`/news/`、全部 `/news/<id>/`、`/team/`、`/publications/` 时，`.brand` 与每个导航项 `<a>` 的 `getBoundingClientRect().left` 和 `.right` 跨页最大偏差 MUST ≤ `1px`。
  - `.site-header` 在 `<768px` 各折行档（含 `325px` / `452px` 折行边界）的渲染高度与折行点 MUST 与 `src/pages/publications.astro` 吸顶偏移保持兼容，不造成年份标题与顶栏重叠或错位；若全项预占粗体宽度引起折行边界微移，须同步微调 `publications.astro` 对应断点或 `top` 偏移。
- `.brand-logo` 显式声明 `width={36} height={27}`（与 `public/logo.svg` 4:3 viewBox 匹配）。

### 1.3 导航激活判定契约（`src/utils.ts`）

| 当前路径（`base: '/nlp-home'`） | `Home` | `News` | `Team` | `Publications` |
| --- | --- | --- | --- | --- |
| `/nlp-home/` 或 `/nlp-home` | `aria-current="page"` | — | — | — |
| `/nlp-home/news/` | — | `aria-current="page"` | — | — |
| `/nlp-home/news/self-taught-rlvr-2026/` | — | `aria-current="page"` | — | — |
| `/nlp-home/news/subdir/probe/` | — | `aria-current="page"` | — | — |
| `/nlp-home/team/` | — | — | `aria-current="page"` | — |
| `/nlp-home/publications/` | — | — | — | `aria-current="page"` |

同时须在单元测试中覆盖 `base: '/'` 根路径部署形态。

### 1.4 通栏 Hero 契约（FR-001, FR-002, SC-001）

- `Hero.astro` 根元素为 `<section class="hero" aria-labelledby="hero-title">`（不携带 `.section` 类）。
- `.hero` 铺满页面内容视口宽度：`|heroRect.left - 0| <= 1px` 且 `|heroRect.right - document.documentElement.clientWidth| <= 1px`，顶部与 `.site-header` 底缘无错位缝隙（`|heroRect.top - headerRect.bottom| <= 1px`）。
- `.hero-inner` 复用 `.container`，内边距与下方 `.section` 内容区左右边界完全对齐。
- 背景采用纯 CSS 浅蓝渐变 + 低对比度点阵纹理，不引入额外图片或动效。

### 1.5 区块标题与卡片悬停契约（FR-004）

- `SectionHeading.astro` 的 `<h2>` 左侧带 `4px` 主题蓝（`var(--blue)`）强调竖条，不改变组件 `Props` 接口。
- 悬停微反馈仅在 `@media (hover: hover) and (pointer: fine)` 下作用于 `.teacher-card:hover`（边框加深至 `#9ec5e3` + 柔和投影，无位移动画，受 `prefers-reduced-motion` 控制）；静态 Join Us 卡片（`.admissions-card`）不呈现可点击浮起投影。

---

## 2. 新闻详情页阅读与导航契约（`src/pages/news/[...id].astro`）

### 2.1 元信息与语言标注（FR-005, FR-006）

- `<BaseLayout title={...} description={entry.data.summary}>` 将文章摘要写入 `<meta name="description">`。
- 精准为中文内容节点标注 `lang="zh-CN"`（`<h1 lang="zh-CN">`、`<div class="news-body" lang="zh-CN">`、目录 `<ol lang="zh-CN">` 与相邻文章目标中文标题 `<span lang="zh-CN">`），使英文界面标签（`<N> min read`、`Contents`、`← Newer`、`Older →`、`← All news`）继续自然继承 `<html lang="en">`。
- 头部展示发布日期 `<time datetime={date.toISOString()}>{dateStr}</time>` 与阅读时长 `<span class="news-read-time">{readingMinutes} min read</span>`（英文标签，最少 `1 min read`；新闻列表与首页卡片不展示阅读时长）。

### 2.2 阅读列宽与目录响应式契约（FR-005, FR-007, SC-003）

| 条件 | 视口宽度 | 布局形态 | 目录形态 |
| --- | --- | --- | --- |
| `tocHeadings.length >= 3` | `≥ 1280px` | 两列 Grid：左主栏 `780px`（`760–820px` 区间）+ `48px` 栏距 + 右吸顶目录栏（`~304px`） | `<aside class="news-toc news-toc--desktop">` 常驻吸顶（标题 `Contents`），折叠卡片隐藏 |
| `tocHeadings.length >= 3` | `< 1280px` | 单列居中（`max-width: 780px; margin-inline: auto`） | `<details class="news-toc news-toc--mobile">` 位于正文上方、默认收起（`<summary>Contents</summary>`），右侧栏隐藏 |
| `tocHeadings.length < 3` | 全部视口 | 单列居中（`max-width: 780px; margin-inline: auto`） | 不渲染任何目录 DOM 节点 |

- 仅收录 `depth === 2` 标题，纯静态零 JS（无 ScrollSpy，移动端 `<details>` 跳转后保持展开），长标题自然折行且行距清晰。
- 跨系统安全锚点偏移：`.news-body :global(h2)` 设置宽裕纯 CSS `scroll-margin-top`（`96px` 默认，`128px` `≤520px`，`168px` `≤360px`），跳转后 `h2Rect.top >= headerRect.bottom`。
- 主栏 `min-width: 0`，宽表格（`.news-table__scroll`）、BibTeX 块（`.news-bib pre`）与图片保持块内滚动或缩放，不引起页面级横向溢出。
- **零新增脚本与测试兼容**：页面中唯一的 `<script is:inline>` 仍为既有 BibTeX 复制脚本，保证 `tests/news-widgets.test.mjs` 27 条测试零回归。

### 2.3 文末相邻文章导航契约（FR-008）

- 按发布日期倒序（`sortNewsEntries`）生成 `<nav class="news-pager" aria-label="Adjacent news">`：
  - `newerArticle` 存在时渲染 `← Newer` + 目标标题链接（指向更新一篇）；
  - `olderArticle` 存在时渲染 `Older →` + 目标标题链接（指向更早一篇）；
  - 仅有一侧存在时只渲染该侧；两侧皆空时不渲染 `.news-pager`。
- 保留 `<p class="back"><a href={withBase('/news/')}>← All news</a></p>`。

---

## 3. Gallery 画廊网格与灯箱契约（`src/components/Gallery.astro` & `src/content.config.ts`）

### 3.1 缩略图加载与 5 MB 构建期源图校验契约（FR-012, SC-004）

- `src/content.config.ts` 的 `validateGalleryEntries()` MUST 调用 `src/utils.ts` 导出的 `assertGalleryImageSize` 校验 `content/gallery/*/*` 每张源图文件体积 ≤ `5,242,880` 字节（`5 MB`），超限时直接抛错中断 `astro check` / `astro build`；并在 `tests/p0-polish.test.mjs` 中覆盖 `≤ 5 MB` 边界与 `> 5 MB` 拒收负向单测。
- 首页画廊网格 `<img>` MUST 使用单一清晰规格 `getImage({ src: photo.data.image, width: 720, format: 'webp', quality: 75 })` 生成的缩略图 URL，并显式输出 `width`、`height`、`loading="lazy"`、`decoding="async"`，总传输体积较原图（约 3.1 MB）降低 ≥ 65%。
- 原图 URL 置于网格原生链接 `<a href={fullSrc}>`，页面初始加载且未点击缩略图时 MUST 不发起原图网络请求；禁用脚本时点击链接直接打开原图。

### 3.2 网格常驻图注契约（FR-009, SC-005）

- 每张卡片结构为垂直 Flex 链接（`<a class="gallery-item" href={fullSrc}>`）：
  - 上方 `.gallery-media`（`aspect-ratio: 4 / 3; overflow: hidden`）：仅承载 `<img>`，零文字叠加遮挡。
  - 下方 `<span class="gallery-caption" lang="zh-CN">`：桌面与移动端均常驻可见，显示完整 `caption`，自然换行、不截断、不溢出卡片边框。

### 3.3 放大查看器契约（FR-010, FR-011, SC-005）

- 启用 JS 时拦截 `.gallery-item` 点击打开原生 `<dialog>`，展示高清原图、完整图注、位置序号（`${k + 1} / ${N}`）与可选 `date`（无 `date` 时日期元素 `hidden` 且不残留孤立分隔符）。
- **防“图不对文”预加载与错误兜底**：打开或切图时立即递增 `loadToken`、将灯箱 `<img>` 先切换为目标条目的已缓存缩略图并同步更新图注/日期/序号，同时后台预加载高清原图；仅在令牌匹配时替换 `src`；加载失败时保持缩略图可见不报错。
- 当 `N > 1` 时渲染 `Previous image` 与 `Next image` 按钮，并支持键盘 `ArrowLeft` / `ArrowRight` 首尾循环切换（`0 ↔ N-1`）；当 `N <= 1` 时不渲染翻页按钮且方向键无操作。
- **响应式控件防遮挡**：窄屏（`<768px`）下翻页按钮置于底部控制栏且尺寸 `≥ 44px × 44px`，绝不叠加遮挡照片主体人物。
- 保持 3 种关闭方式：关闭按钮 `×`、点击遮罩区域、按 `Esc` 键。

---

## 4. 团队成员展示契约（`TeacherCard.astro` / `StudentGroup.astro` / 教师占位 SVG）

### 4.1 教师招生身份徽标与 `<576px` 排版契约（FR-013, SC-006）

- `TeacherCard.astro` 在首页概览态（`detailed = false`）与 Team 完整态（`detailed = true`）均渲染 `advisorRole` 徽标（`PhD Advisor` / `Master's Advisor`）。
- `.teacher-role-row` 以 `display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px;` 并排展示职称与徽标；`<576px` 极窄视口下头像居中于顶部，姓名独占一行左对齐，`.teacher-role-row` 位于姓名下方并允许自然换行，`.teacher-directions` 占满卡片内宽，不挤压姓名、不溢出卡片。

### 4.2 教师占位头像 SVG 契约（FR-014, SC-006）

- 4 个占位 SVG 文件：不包含 `"Photo coming soon"` 文本、不包含贴边描边矩形 `<rect ... stroke=...>`、不包含根标签 `role="img"`；居中呈现清晰姓氏徽章，保持 `480×600` 尺寸与既有文件名。

### 4.3 学生 `TBD` 标签弱化契约（FR-015, SC-007）

- `StudentGroup.astro` 对 `direction.trim() === 'TBD'` 继续原样输出 `{direction}` 文本并追加 `.direction-tag--placeholder`（透明背景、`1px dashed var(--line)`、文字色 `#5a748e`）；真实研究方向保持既有 `.direction-tag` 样式；双栏与三轨对齐零回归。

---

## 5. 排序统一与 CI 门禁契约（FR-018, SC-010）

- `src/pages/index.astro`（保留 `featured` 优先、非 `featured` 补齐至前 8 条的分组逻辑，两组内各自排序）与 `src/pages/publications.astro` 共用 `sortPublications`（`year` 降序 → `date` 降序 → `title` 升序）。
- `package.json` 定义 `"test": "node --test tests/*.test.mjs"`。
- `.github/workflows/deploy.yml` 监听 `push: [main]`、`pull_request: [main]` 与 `workflow_dispatch`，`build` 任务依次执行 `npm ci`、`npx astro check`、`npm test`，随后按事件分流构建：`pull_request` 仅执行 `npm run build` 验证静态构建（不上传 Pages 产物），非 `pull_request` 执行 `withastro/action@v6` 构建并上传 Pages 产物；`deploy` 任务仅在 `github.event_name != 'pull_request'` 事件执行。
