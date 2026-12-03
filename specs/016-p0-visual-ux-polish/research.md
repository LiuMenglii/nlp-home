# Phase 0 Research: 课题组主页 P0 视觉美化与核心浏览体验升级

**Branch**: `016-p0-visual-ux-polish` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

本文件记录实现 P0 全部 18 项功能需求（FR-001–FR-018）及 10 项可衡量验收标准（SC-001–SC-010）前的技术调研与防过度工程化决策（严格遵守 Constitution v2.3.0），确保零未解疑问、零新增外部依赖。

---

## R1. 首屏通栏布局与语义 `<main>` 结构（FR-001, FR-002, SC-001）

- **Decision**:
  1. 在 `src/components/BaseLayout.astro` 中将 `<main class="container"><slot /></main>` 调整为：
     ```html
     <main class="site-main">
       <slot name="hero" />
       <div class="container">
         <slot />
       </div>
     </main>
     ```
  2. 在 `src/pages/index.astro` 中通过 `<Hero slot="hero" />` 渲染首屏横幅；移除 `Hero.astro` 上已无意义的 `.section` 类与 `margin-top: -8px;` 偏移，在内层增加 `<div class="container hero-inner">`，使文字与方向标签严格对齐下方 `.container` 区块，而 `.hero` 背景与 `border-bottom` 铺满 100% 内容视口宽度（`clientWidth`）且与 `.site-header` 底边无缝衔接。
  3. 首屏背景采用纯 CSS 叠加层：底层 `linear-gradient(180deg, var(--sky) 0%, #ffffff 100%)`，上层叠加低对比度点阵纹理 `radial-gradient(rgb(27 120 191 / 0.11) 1px, transparent 1px)`（`background-size: 24px 24px`），不引入图片请求或动画特效。
- **Rationale**:
  - 保留 `<Hero />` 在 `<main>` 地标内，确保页面唯一 `<h1>` 位于主内容区。
  - 与 `100vw` 破框技巧相比，结构化通栏插槽零横向溢出风险，严格满足 Constitution VI。

---

## R2. 全站顶栏跨页横向零位移、半透明层次与短页页脚贴底（FR-003, FR-017, SC-009）

- **Decision**:
  1. **消除滚动条有无引起的整栏水平偏移**：在 `src/styles/global.css` 的 `html` 规则上声明 `scrollbar-gutter: stable;`。在经典滚动条系统（Windows/Linux）下短页面右侧会保留标准滚动条槽位，`SC-001` 统一以 `document.documentElement.clientWidth` 作为通栏齐平判据。
  2. **零高度漂移消除激活导航项加粗抖动**：在 `src/components/Navbar.astro` 中将每个导航链接设为 `display: inline-grid; place-items: center;`，通过零高度伪元素 `::after` 叠在同一网格单元（`grid-area: 1 / 1`）预占 `font-weight: 600` 的精确渲染宽度，同时将可见文字用 `<span>`（同样 `grid-area: 1 / 1`）承载：
     ```css
     .nav-list a {
       display: inline-grid;
       place-items: center;
       padding: 6px 2px;
       font-size: 1rem;
       color: var(--ink-soft);
     }
     .nav-list a > span,
     .nav-list a::after {
       grid-area: 1 / 1;
     }
     .nav-list a::after {
       content: attr(data-label);
       font-weight: 600;
       height: 0;
       visibility: hidden;
       overflow: hidden;
       user-select: none;
       pointer-events: none;
     }
     ```
     相比纵向 `inline-flex; flex-direction: column`，单格 `inline-grid` 叠加不会引入额外 flex 项基线偏移，有助于保持 `.site-header` 渲染高度稳定；但因 4 个导航项同时预占 `font-weight: 600` 宽度会使 `.nav-list` 总宽微增约 4–6px，实施与验收阶段须在 `325px`/`452px` 折行边界实测 `src/pages/publications.astro` 在 `<768px` 下的吸顶年份标题表现，若折行点或顶栏高度发生偏移则同步微调 `publications.astro` 对应断点或 `top` 偏移。
  3. **修正品牌 Logo 固有比例属性**：将 `Navbar.astro` 中 `<img class="brand-logo" width={32} height={32} />` 修正为 `width={36} height={27}`，与 `public/logo.svg` 的 `viewBox="0 19 140 105"`（4:3）一致。
  4. **顶栏半透明层次**：`.site-header` 背景更新为 `background: rgb(255 255 255 / 0.88); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);`。
  5. **短页面页脚贴底**：`body` 声明 `min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;`，`.site-main` 声明 `flex: 1 0 auto;`。
- **Anti-Overengineering Adjustment (Constitution V v2.3.0)**:
  - **舍弃方案**：不在 `BaseLayout.astro` 引入全局 `ResizeObserver` 客户端脚本去动态测量 `--header-h`。原因：保持 `.nav-list a` 零高度漂移并在实测中按需微调 `publications.astro` 静态断点/偏移即可低成本维持零遮挡，而新闻详情页锚点跳转只需要宽裕的纯 CSS `scroll-margin-top` 安全留白即可兼容跨系统字体，完全没必要给每个页面增加全局客户端监听脚本。

---

## R3. 二级 / 嵌套路径导航高亮规则（FR-003, SC-002）

- **Decision**:
  - 在 `src/utils.ts` 新增纯函数 `isNavItemActive(currentPath: string, itemHref: string, isHome = false): boolean`：
    - 使用既有 `normalizePath` 去尾部斜杠；
    - `isHome === true` 仅精确匹配 `current === target`；
    - 其余栏目匹配 `current === target || current.startsWith(`${target}/`)`。
  - 在 `Navbar.astro` 中为 `Home` 标记 `exact: true`，生成 `aria-current="page"`。
  - 在单元测试中同时验证 `base: '/nlp-home'` 与 `base: '/'` 两种路径形态。

---

## R4. 区块标题强调与克制的卡片悬停反馈（FR-004）

- **Decision**:
  - `src/components/SectionHeading.astro`：在 `h2` 左侧通过 `::before` 伪元素增加 `4px × 1.05em` 圆角主题蓝竖条（`background: var(--blue); border-radius: 2px;`），配合 `display: inline-flex; align-items: center; gap: 10px;`。
  - 悬停反馈范围收窄与触屏防粘滞：不在全局 `.card` 上加浮起投影（避免静态整宽 `Admissions` Join Us 卡片误导访客以为整卡可点击），而仅在 `TeacherCard.astro` 的 `@media (hover: hover) and (pointer: fine)` 中为 `.teacher-card:hover` 增加克制的边框加深（`#9ec5e3`）与柔和投影（`0 6px 20px rgb(16 43 78 / 0.06)`），无位移动画，并受全局 `prefers-reduced-motion: reduce` 控制。

---

## R5. 新闻详情页限宽阅读、零 JS 静态目录、阅读时长与 `Newer`/`Older` 导航（FR-005–FR-008, SC-003）

- **Decision**:
  1. **语言与元信息**：`src/pages/news/[...id].astro` 向 `BaseLayout` 传入 `description={entry.data.summary}`；精准为中文内容节点（`<h1 lang="zh-CN">`、`<div class="news-body" lang="zh-CN">`、目录 `<ol lang="zh-CN">` 以及相邻文章目标标题 `<span lang="zh-CN">`）标注中文语言，使 `<N> min read`、`Contents`、`← Newer`、`Older →`、`← All news` 等英文界面标签继续自然继承 `<html lang="en">`（同时保留既有 BibTeX 复制中文状态文案不动，避免无意义改动 `008` 既有 27 条单测）。
  2. **静态目录边界**：仅提取 `headings.filter((h) => h.depth === 2)`，`tocHeadings.length >= 3` 时渲染零 JS 静态目录（不含 ScrollSpy，移动端原生 `<details>` 跳转后允许保持展开）：
     - `≥1280px`：`.news-layout--with-toc` 两列 Grid（`minmax(0, 780px) minmax(240px, 1fr); column-gap: 48px; align-items: start;`），右侧 `<aside class="news-toc news-toc--desktop">` 吸顶（`position: sticky; top: 88px; max-height: calc(100vh - 112px); overflow-y: auto;`），目录项长标题自然换行且具备清晰行距（`line-height: 1.45`）与项间距；
     - `<1280px`：单列居中（`max-width: 780px; margin-inline: auto;`），正文顶部展示原生 `<details class="news-toc news-toc--mobile">`（默认收起，`<summary>Contents</summary>`）；
     - `<3` 个 `h2`：不渲染任何目录 DOM，单列居中 `780px`。
  3. **跨系统安全的纯 CSS 锚点偏移**：为 `.news-body :global(h2)` 设置宽裕且不依赖某台机器小数像素高度的分档 `scroll-margin-top`（默认 `96px`、`≤520px` 时 `128px`、`≤360px` 时 `168px`），确保在 Windows / macOS / Linux 不同默认字体折行下点击目录跳转后 `h2` 标题顶部始终留足安全空间不被顶栏遮挡。
  4. **预计阅读时长**：在 `src/utils.ts` 实现纯函数 `estimateReadingMinutes(markdownBody?: string): number`：
     - 空字符串或非字符串直接返回 `1`；
     - 依次剔除围栏代码块（```` ``` ```` / `~~~`）、HTML 注释、Markdown 图片语法（`![alt](url)`）、Markdown 链接 URL（将 `[text](url)` 替换为 `text`）、表格分隔行（`^\|?[\s:-]+\|[\s|:-]*$`）与 `:::` 指令围栏标记；
     - 按 `CJK 统一表意文字数 / 375 + 拉丁词数 / 200` 向上取整并 `Math.max(1, ...)`。
     - 仅展示在新闻详情页头部（`<N> min read`），列表页与首页卡片不展示。
  5. **无歧义相邻文章导航**：在 `src/utils.ts` 抽离统一排序 `sortNewsEntries`（`date` 降序，`id` 升序 tiebreak），供首页、新闻列表页与详情页 `getStaticPaths()` 共用。详情页底部相邻导航采用无歧义标签 **`← Newer`**（`sorted[i - 1]`，发布时间更新一篇）与 **`Older →`**（`sorted[i + 1]`，发布时间更早一篇），保留 `← All news`。
  6. **零新增脚本**：保持 `news/[...id].astro` 中唯一的 `<script is:inline>` 仍为 BibTeX 复制脚本，`tests/news-widgets.test.mjs` 27 条测试零回归。

---

## R6. Gallery 5 MB 构建期校验、单一 `720px` WebP 缩略图、原生链接渐进增强与灯箱交互（FR-009–FR-012, SC-004, SC-005）

- **Decision**:
  1. **构建期 `≤ 5 MB` 源图校验**：在 `src/utils.ts` 导出 `MAX_GALLERY_IMAGE_BYTES = 5 * 1024 * 1024`（`5,242,880` 字节）与纯校验函数 `assertGalleryImageSize(filePath, sizeBytes, maxBytes?)`，由 `src/content.config.ts` 的 `validateGalleryEntries()` 对每张 `imagePath` 调用 `assertGalleryImageSize(`${entryPath}/${imageName}`, statSync(imagePath).size)`，超限时直接抛出带文件路径与实际体积的清晰中文错误中断 `astro check` / `astro build`；同时便于 `tests/p0-polish.test.mjs` 直接覆盖 `≤ 5 MB` 边界与 `> 5 MB` 拒收负向单测。同步更新 `content/README.md` 中的体积上限说明（`≤500KB` → `≤5MB`）。当前仓库 12 张画廊源图最大为 562 KB，全部已合规，无需手动重压缩。
  2. **单一清晰规格 `720px` WebP 缩略图（Anti-Overengineering）**：
     - 在 `Gallery.astro` 中调用 `getImage({ src: photo.data.image, width: 720, format: 'webp', quality: 75 })` 为每张画廊图生成单一规格缩略图，并在 `<img>` 上显式输出 `width={thumb.attributes.width}`、`height={thumb.attributes.height}`、`loading="lazy"`、`decoding="async"`。
     - 相比生成双档 `480w + 840w` + 复杂 `sizes` 媒体查询（构建资产翻倍且维护脆弱），单一 `720px` WebP 兼顾桌面 4 列（272px × 2.6x）与移动端 1–2 列高分屏清晰度，总体积约 ~600 KB（相比 3.1 MB 原图降幅约 ~80%，远超 SC-004 的 65% 目标），严格符合 Constitution V v2.3.0。
  3. **原生 `<a href>` 渐进增强 + 下方常驻中文图注**：
     - 网格卡片采用 `<a class="gallery-item" href={fullSrc} data-gallery-index={idx} data-gallery-thumb={thumb.src} data-gallery-caption={caption} data-gallery-date={date ?? ''}>`：禁用 JS 时点击直接打开原图；启用 JS 时 `e.preventDefault()` 拦截并打开 `<dialog>` 灯箱。
     - 上半部 `.gallery-media`（`aspect-ratio: 4 / 3; overflow: hidden;`）零遮挡完整展示照片，下半部 `<span class="gallery-caption" lang="zh-CN">` 常驻自然换行不截断。现有两张同图注团建照片保持原数据不变。
  4. **灯箱防“图不对文”预加载与移动端底部控制栏**：
     - 切图时先递增请求令牌 `loadToken`，立即将灯箱 `<img>` 显示为已缓存的 `thumbSrc`（瞬时对齐新图与新图注，绝不残留上一张图）并标记 `.is-loading`，同时用 `new Image()` 后台加载 `fullSrc`；仅当 `token === loadToken` 时替换为高清原图；若加载失败保留缩略图并清除 loading 态，不崩溃。
     - `photos.length > 1` 时渲染上一张/下一张按钮并支持 `ArrowLeft`/`ArrowRight` 首尾循环切换（`(index + total) % total`）；`photos.length <= 1` 时不渲染按钮且忽略方向键。
     - 控件布局：桌面端（`≥768px`）翻页按钮可置于图片两侧/工具栏，移动端（`<768px`）收纳至底部控制栏（与页码/日期同行或独立行，按钮尺寸 `≥ 44px × 44px`），绝不遮挡合照边缘人物。
     - 日期展示：有 `date` 时展示，无 `date` 时 `hidden` 且通过 `.gallery-meta-date:not([hidden])::after` 控制分隔点，不残留孤立分隔符。

---

## R7. 团队成员信息清晰化与占位头像清理（FR-013–FR-015, SC-006, SC-007）

- **Decision**:
  1. **导师招生身份徽标与 `<576px` 迭代排版**：复用 `advisorRole: 'phd' | 'master'` 在 `TeacherCard.astro` 渲染 `PhD Advisor` / `Master's Advisor` 胶囊徽标，放入 `.teacher-role-row` 与 `.teacher-title` 并列换行；`<576px` 极窄视口下头像居中于顶部，姓名独占一行左对齐，`.teacher-role-row` 位于姓名下方自然换行，`.teacher-directions` 占满卡片内宽。
  2. **教师占位 SVG 清理**：原地更新 4 个占位 SVG，移除内部 `<rect ... stroke="#cfe1ee">`、`"Photo coming soon"` 与根标签多余的 `role="img"`，保留 `480×600` 尺寸与纯净姓氏学术徽章。
  3. **学生 `TBD` 标签继续展示并视觉弱化**：在 `StudentGroup.astro` 对 `direction.trim() === 'TBD'` 追加 `.direction-tag--placeholder`（透明底、`1px dashed var(--line)`、`#5a748e` 对比度 ~4.85:1），原样输出文本，双栏与三轨对齐零回归。

---

## R8. 排序统一、清理冗余代码与 CI 质量门禁（FR-018, SC-010）

- **Decision**:
  1. **统一论文排序**：在 `src/utils.ts` 抽离 `sortPublications`（`year` 降序 → `date` 降序 → `title` 字典序升序），供 `src/pages/index.astro`（首页代表性论文保留 `featured` 优先、非 `featured` 补齐至前 8 条逻辑，两组内分别调用 `sortPublications`）与 `src/pages/publications.astro` 共用（两处真实复用，符合 Constitution V）。
  2. **清理死代码与文案小瑕疵**：
     - 删除 `src/pages/index.astro` 与 `src/pages/team.astro` 中重复的 `@media (max-width: 1279.98px)`；
     - 统一首页 `<title>` 分隔符为 `·`（`${site.groupName} · ${site.instituteZh}`），并在 `global.css` 补充 `'Inter'` 本地字体回退注释；
     - 修正 `content/news/homepage-relaunch.md` 中过时的 `"认知智能生成研究组"` → `"认知智能生成课题组"` 与 `"加入我们"` → `"Join Us"`；清理 `content/README.md` 末尾已过期的 `content-review.md` 引用。
  3. **CI 测试与 PR 门禁**：
     - `package.json` 增加 `"test": "node --test tests/*.test.mjs"`；
     - `.github/workflows/deploy.yml` 增加 `pull_request: branches: [main]` 触发，在 `build` job 的 `astro check` 后新增 `npm test` 步骤；将最终构建步骤按事件拆分：`pull_request` 仅执行 `npm run build`（避免上传无人消费的 Pages artifact 或在 Fork PR 权限下失败），非 `pull_request` 执行 `withastro/action@v6` 构建并上传 Pages 产物；`deploy` job 仅在 `github.event_name != 'pull_request'` 时执行。
  4. **不做无关重构（Constitution V）**：不重写 `src/content.config.ts` 既有的 `readFrontmatterScalars` 解析逻辑，不在本特性处理域名迁移/自定义 404/SEO。
