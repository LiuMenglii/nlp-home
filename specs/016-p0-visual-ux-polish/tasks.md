# 任务清单：课题组主页 P0 视觉美化与核心浏览体验升级

**输入文档**：`/specs/016-p0-visual-ux-polish/` 下的全部设计产物  
**前置产物**：`plan.md`（必需）、`spec.md`（必需，提供用户故事）、`research.md`、`data-model.md`、`contracts/ui-layout-contracts.md`、`quickstart.md`

**测试策略**：FR-018 与 SC-010 明确要求补齐自动化单元测试与 CI 质量门禁（`tests/p0-polish.test.mjs`、`npm test` 及 `.github/workflows/deploy.yml`），同时保持既有 `tests/news-widgets.test.mjs`（27 条回归测试，不改动）全部通过，并按 Constitution VI 执行真实浏览器九档视口及折行边界的逐元素几何验收。

**组织方式**：任务按用户故事分组编排，确保每个用户故事均可独立实施与验证，严格遵守 **Constitution v2.3.0**（含原则 V「最小复杂度与防止过度工程化」、原则 VI「无布局破损」及「Spec Kit 集成工具切换豁免」）。

## 任务格式：`[ID] [P?] [Story] 描述`

- **[P]**：可并行执行（修改不同文件，且不依赖尚未完成的前置任务）
- **[Story]**：所属用户故事编号（`US1`、`US2`、`US3`、`US4`）
- 每条任务均给出精确的仓库相对文件路径

## 路径约定

单一 Astro SSG 静态站点仓库结构：
- 根目录配置与 CI：`package.json`、`.github/workflows/deploy.yml`
- 结构化内容目录：`content/`
- 源码目录：`src/utils.ts`、`src/content.config.ts`、`src/styles/`、`src/components/`、`src/pages/`
- 自动化测试：`tests/`

---

## Phase 1：初始化准备（项目测试命令与 CI 质量门禁）

**阶段目标**：在正式功能开发前打通项目测试命令以及 Pull Request / 部署前 CI 校验门禁。

- [x] T001 在 `package.json` 中新增 `"test": "node --test tests/*.test.mjs"` 脚本
- [x] T002 [P] 更新 `.github/workflows/deploy.yml`：新增 `pull_request: branches: [main]` 触发；在 `build` 任务中于 `npx astro check` 之后新增 `npm test` 步骤；将最终构建步骤按事件分流——`pull_request` 事件仅运行 `npm run build` 验证静态构建（不上传无消费的 Pages artifact，避免 Fork PR 权限风险），非 `pull_request` 事件运行 `withastro/action@v6` 构建并上传 Pages 产物；为 `deploy` 任务添加 `if: github.event_name != 'pull_request'` 守卫

---

## Phase 2：基础底座（共享纯函数与全站布局外壳）

**阶段目标**：补齐跨页面与多用户故事共用的纯函数工具、全站基础样式与通栏/页脚贴底外壳。

**⚠️ 关键门禁**：在开始依赖 `src/utils.ts`、`src/styles/global.css` 或 `src/components/BaseLayout.astro` 的用户故事任务前，必须先完成本阶段。

- [x] T003 在 `src/utils.ts` 中实现共享纯函数：使用 `import.meta.env?.BASE_URL ?? '/'` 保护 `BASE` 以支持 Node 单测直接导入；保留 `withBase` 与 `normalizePath`；新增 `isNavItemActive(currentPath: string, itemHref: string, isHome = false): boolean`（`isHome === true` 时基于 `normalizePath` 精确匹配，其余栏目匹配 `current === target || current.startsWith(`${target}/`)`）；新增 `sortNewsEntries<T extends { id: string; data: { date: Date } }>`（`date` 降序、`id` 升序 tiebreak，返回新数组）；新增 `sortPublications<T extends { data: { year: number; date?: string; title: string } }>`（`year` 降序 → `date ?? ''` 降序 → `title` 字典序升序，返回新数组）；新增 `estimateReadingMinutes(markdownBody?: string): number`（空值或非字符串返回 `1`；依次剔除围栏代码块 ```` ``` ````/`~~~`、HTML 注释、Markdown 图片 `![alt](url)`、链接 URL 保留文本 `[text](url)` → `text`、表格分隔行 `^\|?[\s:-]+\|[\s|:-]*$` 与 `:::` 指令围栏，按 `Math.max(1, Math.ceil(cjkCount / 375 + latinWordCount / 200))` 计算）；新增 `MAX_GALLERY_IMAGE_BYTES = 5 * 1024 * 1024`（`5,242,880` 字节）与 `assertGalleryImageSize(filePath: string, sizeBytes: number, maxBytes = MAX_GALLERY_IMAGE_BYTES): void`（超限时抛出带文件路径与实际体积的清晰中文错误）
- [x] T004 [P] 更新 `src/styles/global.css` 中的全站基础布局样式：在 `html` 上增加 `scrollbar-gutter: stable;` 与 `scroll-behavior: smooth;`（在 `@media (prefers-reduced-motion: reduce)` 中重置为 `html { scroll-behavior: auto; }`）；为 `body` 设置 `min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column;`；新增 `.site-main { flex: 1 0 auto; }`；补充 `'Inter'` 本地字体回退注释；严禁在 `html`、`body`、`.site-main` 或 `.container` 上设置 `overflow-x: hidden` 或 `overflow-x: clip`
- [x] T005 [P] 更新 `src/components/BaseLayout.astro` 的全站外壳结构：将 `<main class="container"><slot /></main>` 替换为 `<main class="site-main"><slot name="hero" /><div class="container"><slot /></div></main>`，确保通栏 Hero 保留在 `<main>` 地标内，同时让内容不足一屏的页面将 `.site-footer` 自然推至视口底部

**检查点**：共享工具函数与全站通栏/页脚贴底底座就绪，可以开始各用户故事的实施。

---

## Phase 3：User Story 1 - 首屏通栏视觉呈现与新闻子页导航高亮（优先级：P1）🎯 MVP

**阶段目标**：让首页首屏横幅铺满页面内容视口宽度（`clientWidth`）并与半透明毛玻璃顶栏无缝衔接，叠加克制的学术点阵纹理；修复全部新闻详情页及嵌套子路径下的 `News` 高亮；消除跨页顶栏水平偏移与激活加粗抖动并兼顾 `publications.astro` 吸顶兼容；增加区块标题主题蓝竖条与仅限桌面精准指针设备的教师名片悬停微反馈。

**独立验收标准**：在桌面端（`1280px`/`1440px`/`1920px`）与移动端（`320px`/`375px`）访问 `/nlp-home/`、`/nlp-home/news/`、`/nlp-home/news/self-taught-rlvr-2026/`、`/nlp-home/news/acl-2025-spc-award/`、`/nlp-home/team/` 与 `/nlp-home/publications/`：确认 `.hero` 左右边缘与 `0`/`clientWidth` 偏差 ≤ 1px 且紧贴 `.site-header` 底缘；`.brand` 与 4 个一级导航项跨页水平偏移 ≤ 1px；短页面 `.site-footer` 紧贴视口底部（±1px）；所有新闻详情页仅 `News` 带 `aria-current="page"`；区块标题带主题蓝竖条；仅 `.teacher-card` 在桌面悬停时呈现克制投影（静态 Join Us 卡片保持沉稳）。

### User Story 1 实施任务

- [x] T006 [P] [US1] 重构 `src/components/Hero.astro` 为通栏横幅：从 `<section class="hero" aria-labelledby="hero-title">` 移除 `.section` 类与 `margin-top: -8px`，用 `<div class="container hero-inner">` 包裹内部文字与标签以对齐下方区块，在 `linear-gradient(180deg, var(--sky) 0%, #ffffff 100%)` 之上叠加纯 CSS 低对比度点阵纹理（`radial-gradient(rgb(27 120 191 / 0.11) 1px, transparent 1px)`，`background-size: 24px 24px`）
- [x] T007 [P] [US1] 升级 `src/components/Navbar.astro`：为 `.site-header` 应用半透明毛玻璃背景（`rgb(255 255 255 / 0.88)`、`backdrop-filter: blur(10px)`、`-webkit-backdrop-filter: blur(10px)`）；改用 `isNavItemActive(Astro.url.pathname, item.href, item.exact)` 判断高亮（为 `Home` 标记 `exact: true`）；通过 `.nav-list a { display: inline-grid; place-items: center; }` 将 `<span>{item.label}</span>` 与零高度粗体伪元素 `::after`（`content: attr(data-label); font-weight: 600; height: 0; visibility: hidden; overflow: hidden; user-select: none; pointer-events: none;`）叠在 `grid-area: 1 / 1` 以零高度漂移消除加粗位移（并在 `T026` 实测 `publications.astro` 在 `325px`/`452px` 折行边界的兼容性）；将 `.brand-logo` 固有宽高修正为 `width={36} height={27}`（匹配 `public/logo.svg` 的 4:3 viewBox）
- [x] T008 [P] [US1] 在 `src/components/SectionHeading.astro` 中为 `h2`（`display: inline-flex; align-items: center; gap: 10px;`）增加左侧 `4px × 1.05em` 主题蓝圆角竖条（`::before`，`background: var(--blue); border-radius: 2px;`），不改变组件 `Props`
- [x] T009 [P] [US1] 在 `src/components/TeacherCard.astro` 中，严格限定在 `@media (hover: hover) and (pointer: fine)` 内为 `.teacher-card:hover` 增加克制悬停反馈（边框色 `#9ec5e3`、轻投影 `0 6px 20px rgb(16 43 78 / 0.06)`、无位移且遵循 `prefers-reduced-motion`），不影响静态 `.card`（Join Us）
- [x] T010 [US1] 更新 `src/pages/index.astro`：以 `<Hero slot="hero" />` 挂载通栏首屏；统一 `<title>` 分隔符为 `·`（`${site.groupName} · ${site.instituteZh}`）；用 `src/utils.ts` 的 `sortNewsEntries` 替换内联新闻排序；保留代表性论文的 `featured` 优先、非 `featured` 补齐至前 8 条的分组逻辑，两组内分别改用 `sortPublications` 替换原 `byTimeDesc`；删除冗余的 `@media (max-width: 1279.98px)` `.teacher-grid` 媒体查询（依赖 T005、T006）

**检查点**：User Story 1 完成，可作为 P1 MVP 独立验收。

---

## Phase 4：User Story 2 - 新闻长文舒适阅读与小节目录导航（优先级：P1）

**阶段目标**：为新闻详情页提供 `780px` 舒适阅读列宽、精准的 `<meta name="description">` 与中文内容节点 `lang="zh-CN"` 标注、`<N> min read` 阅读时长、针对 ≥3 个二级标题的零 JS 静态 `Contents` 目录（`≥1280px` 右侧吸顶、`<1280px` 顶部默认收起 `<details>`、不足 3 个不渲染）、跨系统安全的纯 CSS `scroll-margin-top` 锚点偏移，以及无歧义的 `← Newer` / `Older →` 相邻文章导航，同时确保 `tests/news-widgets.test.mjs` 27 条测试零回归。

**独立验收标准**：在 `1280px`/`1440px` 与 `375px`/`768px`/`1024px` 下分别打开 `/nlp-home/news/self-taught-rlvr-2026/`（5 个二级标题）与 `/nlp-home/news/acl-2025-spc-award/`（<3 个二级标题）：确认长文主栏宽 `760px–820px`、宽屏右侧 `Contents` 吸顶可见、窄屏默认收起 `<details>` 目录、点击全部目录项跳转后 `h2Rect.top >= headerRect.bottom`、`<N> min read` 仅在详情页显示、`<meta name="description">` 与中文内容节点 `lang="zh-CN"` 准确且英文界面标签仍继承 `lang="en"`、`← Newer` / `Older →` 符合发布日期倒序、短篇新闻不渲染目录 DOM，且 `node --test tests/news-widgets.test.mjs` 27 条全绿。

### User Story 2 实施任务

- [x] T011 [P] [US2] 更新 `src/pages/news/index.astro`，改用 `src/utils.ts` 的 `sortNewsEntries` 对新闻列表排序（按 FR-006 有意不在列表卡片显示阅读时长）
- [x] T012 [US2] 更新 `src/pages/news/[...id].astro` 的 frontmatter 与模板结构：在 `getStaticPaths()` 中调用 `sortNewsEntries` 排序并传入 `newerArticle`（`sorted[i - 1]`，`{ id, title } | null`）与 `olderArticle`（`sorted[i + 1]`，`{ id, title } | null`）；从 `await render(entry)` 提取 `{ Content, headings }`，过滤 `tocHeadings = headings.filter((h) => h.depth === 2)` 并计算 `hasToc = tocHeadings.length >= 3`；调用 `estimateReadingMinutes(body)` 计算阅读时长；向 `BaseLayout` 传入 `description={entry.data.summary}`；精准在中文内容节点标注 `lang="zh-CN"`（`<h1 lang="zh-CN">`、`<div class="news-body" lang="zh-CN">`、目录 `<ol lang="zh-CN">` 及相邻文章目标标题 `<span lang="zh-CN">`），使英文界面控件（`<N> min read`、`Contents`、`← Newer`、`Older →`、`← All news`）自然继承 `<html lang="en">`；在 `<header>` 中展示 `<time>` 与 `<span class="news-read-time">{readingMinutes} min read</span>`；仅在 `hasToc` 为真时渲染 `<aside class="news-toc news-toc--desktop" aria-label="Contents">` 与默认收起的 `<details class="news-toc news-toc--mobile"><summary>Contents</summary>...</details>`；在 `← All news` 上方渲染 `<nav class="news-pager" aria-label="Adjacent news">`（仅渲染存在的 `← Newer` / `Older →` 方向）；不新增任何 `<script>` 块，完整保留既有 BibTeX 复制 `<script is:inline>`
- [x] T013 [US2] 为 `src/pages/news/[...id].astro` 添加限宽阅读、目录、锚点偏移与相邻导航样式：单列阅读区限定 `max-width: 780px; margin-inline: auto;`，正文主栏设置 `min-width: 0`（保留 `.news-table__scroll` 与 `.news-bib pre` 的块内横向滚动）；在 `@media (min-width: 1280px)` 下将 `.news-layout--with-toc` 设为两列 Grid（`grid-template-columns: minmax(0, 780px) minmax(240px, 1fr); column-gap: 48px; align-items: start;`），右侧 `.news-toc--desktop` 吸顶（`position: sticky; top: 88px; max-height: calc(100vh - 112px); overflow-y: auto;`）并隐藏 `.news-toc--mobile`；在 `<1280px` 显示 `.news-toc--mobile` 并隐藏 `.news-toc--desktop`；长目录项自然折行（`line-height: 1.45`）；为 `.news-body :global(h2)` 设置跨系统安全的宽裕纯 CSS `scroll-margin-top`（默认 `96px`、`@media (max-width: 520px)` 为 `128px`、`@media (max-width: 360px)` 为 `168px`）；设置 `.news-pager` 桌面双列与移动端堆叠样式（依赖 T012）

**检查点**：User Story 1 与 User Story 2 均独立可用，新闻详情页零新增客户端脚本。

---

## Phase 5：User Story 3 - 活动画廊图注可见化、灯箱连续翻看与轻量加载（优先级：P1）

**阶段目标**：在构建期强制执行画廊源图单张 `≤ 5 MB`（`5,242,880` 字节）校验；首页画廊网格仅加载构建期派生的单一 `720px` WebP 缩略图（总传输体积较原图降幅 ≥ 65%）；在原生 `<a href={fullSrc}>` 渐进增强卡片的照片下方常驻展示完整不截断的 `lang="zh-CN"` 图注条；升级 `<dialog>` 灯箱支持首尾循环翻页、键盘左右键、`k / N` 序号、条件日期、防“图不对文”的缩略图先行预加载（含竞态保护与失败兜底）及 `<768px` 底部控制栏（热区 `≥ 44px × 44px`）。

**独立验收标准**：执行 `astro check` 与 `astro build` 验证源图 `≤ 5 MB` 校验通过且 `dist/index.html` 引用 12 张 `.webp` 缩略图（总体积较 ~3.1 MB 原图降幅 ≥ 65%）；清缓存访问 `/nlp-home/` 确认未点击前零 `.jpg` 原图请求、桌面与移动端 12 条常驻图注均完整可读且不遮挡照片；打开灯箱测试按钮与 `ArrowLeft`/`ArrowRight` 首尾循环（`1 ↔ 12`）、无日期条目不残留分隔符、弱网节流切换无旧图配新文、移动端底部控制栏不遮挡合照且热区 ≥ 44×44px，以及禁用 JS 时点击缩略图直接打开原图。

### User Story 3 实施任务

- [x] T014 [P] [US3] 在 `src/content.config.ts` 的 `validateGalleryEntries()` 中导入并调用 `src/utils.ts` 的 `assertGalleryImageSize(`${entryPath}/${imageName}`, statSync(imagePath).size)`，在构建期强制校验每张画廊源图不超过 `5 MB`（`5,242,880` 字节），超限时直接抛出含文件路径与实际体积的中文错误中断构建（依赖 T003）
- [x] T015 [P] [US3] 更新 `content/README.md`，将画廊图片体积规范从 `≤500KB` 同步更新为 `≤5MB`，并注明构建期硬校验与自动派生 WebP 缩略图机制
- [x] T016 [US3] 重构 `src/components/Gallery.astro` 的 frontmatter 与 HTML 结构：调用 `getImage({ src: photo.data.image, width: 720, format: 'webp', quality: 75 })` 为每张照片生成单一清晰规格缩略图；每张网格卡片改用原生链接 `<a class="gallery-item" href={fullSrc} data-gallery-index={idx} data-gallery-thumb={thumb.src} data-gallery-caption={caption} data-gallery-date={date ?? ''}>`，上方 `.gallery-media` 仅承载 `<img>`（显式声明 `width`、`height`、`loading="lazy"`、`decoding="async"`，零文字遮挡），下方展示 `<span class="gallery-caption" lang="zh-CN">{caption}</span>`；升级 `<dialog class="gallery-dialog">` 结构，包含图片展示区、中文图注（`lang="zh-CN"`）、条件日期 `<span class="gallery-meta-date" data-gallery-date hidden>`、位置序号 `<span class="gallery-meta-counter" data-gallery-counter>`、关闭按钮 `×`，以及仅在 `photos.length > 1` 时渲染的上一张/下一张按钮
- [x] T017 [US3] 在 `src/components/Gallery.astro` 中实现灯箱客户端脚本与响应式样式：点击 `.gallery-item` 时 `e.preventDefault()` 在 `currentIndex` 打开 `<dialog>`；为上一张/下一张按钮及键盘 `ArrowLeft`/`ArrowRight` 实现首尾循环切换 `(index + total) % total`（`total <= 1` 时忽略）；通过 `loadToken` 竞态令牌在切图瞬间先展示已缓存的 `thumbSrc` 并标记 `.is-loading`，同步更新图注、序号与日期（空值保持 `hidden`），后台用 `new Image()` 预加载 `fullSrc` 且仅当 `token === loadToken` 时替换大图，加载失败保留缩略图不崩溃；保留关闭按钮、遮罩点击与 `Esc` 关闭；编写垂直 Flex 网格卡片、常驻换行图注、`.gallery-meta-date:not([hidden])::after` 条件分隔符，以及 `<768px` 底部控制栏（热区 `≥ 44px × 44px`，不遮挡照片主体）样式（依赖 T016）

**检查点**：User Story 1、2、3 均可独立运行、渐进增强且满足加载性能目标。

---

## Phase 6：User Story 4 - 团队成员信息清晰化（导师招生身份、学生待定方向弱化与占位头像优化）（优先级：P2）

**阶段目标**：在首页与 Team 页的每位教师名片上展示既有 `advisorRole` 对应的 `PhD Advisor` / `Master's Advisor` 徽标并优化 `<576px` 极窄屏纵向排布；将 4 个杂乱的教师占位 SVG 清理为单层边框姓氏学术徽章；对精确匹配 `TBD` 的学生研究方向标签继续保留展示并应用低权重虚线弱化样式，同时保持双栏与三轨对齐零回归。

**独立验收标准**：在 `320px`–`1920px` 访问 `/nlp-home/` 与 `/nlp-home/team/`：核对两页均正确显示 1 位 `PhD Advisor` 与 3 位 `Master's Advisor`；`<576px` 下姓名独占一行左对齐、职称与徽标在下一行自然换行且无溢出；4 个教师占位 SVG 不含双层描边、`"Photo coming soon"` 与多余根 `role="img"`；全部 `TBD` 学生标签原样保留并以 `.direction-tag--placeholder` 弱化展示，真实方向标签及 31 位学生的双栏/三轨对齐零回归。

### User Story 4 实施任务

- [x] T018 [US4] 更新 `src/components/TeacherCard.astro`：读取 `advisorRole`（`'phd' | 'master'`），在首页概览与 Team 完整两种模式下均在 `.teacher-role-row`（`display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px;`）内于 `.teacher-title` 旁渲染 `PhD Advisor` / `Master's Advisor` 徽标；将 `@media (max-width: 575.98px)` 从原 `1fr auto` 网格改为纵向堆叠——头像顶部水平居中、`h3` 姓名独占一行左对齐、`.teacher-role-row` 在其下自然换行、`.teacher-directions` 占满卡片内宽（修改同一文件 `TeacherCard.astro`，须在 T009 之后执行）
- [x] T019 [P] [US4] 清理全部 4 个教师占位 SVG：移除内部描边矩形 `<rect ... stroke="#cfe1ee" ... />`、`"Photo coming soon"` 文案与根标签多余的 `role="img"` 属性，保留 `480×600` 画布与简洁居中姓氏学术徽章，涉及 `content/teachers/01-lin-zheng/lin-zheng.svg`、`content/teachers/02-fu-peng/fu-peng.svg`、`content/teachers/03-wu-dayan/wu-dayan.svg` 与 `content/teachers/04-gu-jingzi/gu-jingzi.svg`
- [x] T020 [P] [US4] 更新 `src/components/StudentGroup.astro`：在 PhD Candidates 与 Master's Students 两个列表中对每项方向判断 `direction.trim() === 'TBD'`，保留原样输出 `{direction}` 文本同时追加 `.direction-tag--placeholder`（`background: transparent; border: 1px dashed var(--line); color: #5a748e;`），不改动双栏切分、三轨网格与移动端换行规则

**检查点**：全部 4 个用户故事均已独立实现并可单独验证。

---

## Phase 7：收尾清理与跨故事综合验收

**阶段目标**：完成 FR-018 剩余一致性清理、补充自动化单元测试与负向边界校验，并执行完整的 `quickstart.md` 静态检查、无脚本降级与真实 Chromium 九档视口及折行边界几何验收。

- [x] T021 [P] 更新 `src/pages/publications.astro`，复用 `src/utils.ts` 的 `sortPublications` 以确保首页代表性论文与 Publications 页共用一致的排序口径（`year` 降序 → `date` 降序 → `title` 升序）
- [x] T022 [P] 删除 `src/pages/team.astro` 中冗余的 `@media (max-width: 1279.98px)` `.teacher-grid` 媒体查询
- [x] T023 [P] 修正 `content/news/homepage-relaunch.md` 中过时的课题组称谓（`认知智能生成研究组` / `研究组` → `认知智能生成课题组` / `课题组`）与导航引用（`加入我们` → `Join Us`）
- [x] T024 移除 `content/README.md` 末尾已过期的 `specs/001-homepage-rebuild/content-review.md` 段落/引用（修改同一文件 `content/README.md`，须在 T015 之后执行）
- [x] T025 [P] 创建自动化单元测试与仓库不变量测试套件 `tests/p0-polish.test.mjs`，覆盖：`isNavItemActive` 在 `base: '/nlp-home'` 与 `base: '/'` 两种部署形态下的精确/前缀/嵌套/非匹配用例；`estimateReadingMinutes`（空值/undefined → `1`、中文、英文、中英混合，以及剔除围栏代码块/HTML 注释/图片/链接 URL/表格分隔行/`:::` 指令围栏）；`sortNewsEntries`（日期降序 + `id` tiebreak + 不修改原数组）；`sortPublications`（年份降序 → 日期降序 → 标题升序 + 不修改原数组）；`assertGalleryImageSize` 精确边界通过（`5,242,880` 字节）与超限拒收负向用例（`5,242,881` 字节抛出含文件路径与体积的中文错误）；仓库全部画廊源图体积检查（`≤ 5,242,880` 字节）；以及 4 个教师占位 SVG 洁净度检查（无 `"Photo coming soon"`、无 `stroke="#cfe1ee"`、无根 `role="img"`）（依赖 T003、T014、T019）
- [x] T026 按 `specs/016-p0-visual-ux-polish/quickstart.md` 执行端到端综合验收：依次运行 `ASTRO_TELEMETRY_DISABLED=1 npm run check`、`npm test`（确认既有 27 条 `tests/news-widgets.test.mjs` 与全部新增 `tests/p0-polish.test.mjs` 通过）和 `ASTRO_TELEMETRY_DISABLED=1 npm run build`；核查 `dist/index.html` 中画廊缩略图为 12 张 WebP 且传输体积降幅 ≥ 65%、核查静态 HTML 输出与禁用 JS 降级行为；使用真实 Chromium 对全部 6 个目标页面（`/`、`/news/`、`/news/self-taught-rlvr-2026/`、`/news/acl-2025-spc-award/`、`/team/`、`/publications/`）在全部 9 档视口（`320px`、`375px`、`480px`、`576px`、`768px`、`1024px`、`1280px`、`1440px`、`1920px`）执行逐元素 `getBoundingClientRect()` 无布局破损审计，并额外核查 `/publications/` 在 `325px`/`452px` 折行边界处的 `.site-header` 渲染高度与吸顶年份标题零遮挡（如实测折行点或高度有偏移，同步微调 `src/pages/publications.astro` 对应断点/偏移并复测），确认满足 SC-001–SC-010 与 Constitution VI

---

## 依赖关系与执行顺序

### 阶段依赖

- **Phase 1（初始化准备）**：无前置依赖，可立即启动（`T001`、`T002` 并行）。
- **Phase 2（基础底座）**：在 Phase 1 后立即执行（`T003`、`T004`、`T005` 并行）——**阻塞**所有依赖 `src/utils.ts`、`BaseLayout.astro` 或 `global.css` 的用户故事任务。
- **Phase 3–6（用户故事）**：均依赖 Phase 2 完成：
  - **US1（P1 — MVP）**：`T006`、`T007`、`T008`、`T009` 并行 → `T010`。
  - **US2（P1）**：独立于 US1；`T011` 与 `T012` 并行 → `T013`。
  - **US3（P1）**：独立于 US1 与 US2；`T014`、`T015`、`T016` 并行 → `T017`。
  - **US4（P2）**：`T019`、`T020` 不依赖前述故事；`T018` 与 US1 的 `T009` 修改同一文件 `src/components/TeacherCard.astro`，须在 `T009` 完成后执行以避免冲突。
- **Phase 7（收尾清理）**：`T021`、`T022`、`T023` 可在 Phase 2 后执行；`T024` 须在 `T015` 之后执行；`T025` 须在 `T003`、`T014`、`T019` 之后执行；`T026` 在所有实现与测试任务完成后最后执行。

### 用户故事间依赖

- **User Story 1（P1）**：依赖 Phase 2（`T003`、`T004`、`T005`），不依赖其他故事。
- **User Story 2（P1）**：依赖 Phase 2（`T003`、`T004`），独立于 US1、US3、US4。
- **User Story 3（P1）**：依赖 Phase 2（`T003`、`T004`），独立于 US1、US2、US4。
- **User Story 4（P2）**：`T019`、`T020` 无跨故事依赖；`T018` 与 US1 的 `T009` 共享 `src/components/TeacherCard.astro`。

---

## 并行执行示例

### 并行示例：基础底座（Phase 2）

```text
T003：在 src/utils.ts 实现共享纯函数（含 assertGalleryImageSize）
T004：在 src/styles/global.css 更新全站基础布局样式
T005：在 src/components/BaseLayout.astro 更新全站外壳与 hero 插槽
```

### 并行示例：User Story 1

```text
T006：在 src/components/Hero.astro 重构通栏首屏与点阵微纹理
T007：在 src/components/Navbar.astro 升级毛玻璃顶栏、子路径高亮、inline-grid 零位移与 36×27 Logo
T008：在 src/components/SectionHeading.astro 增加主题蓝强调竖条
T009：在 src/components/TeacherCard.astro 增加仅桌面精准指针设备的悬停微反馈
# 随后顺序执行：
T010：在 src/pages/index.astro 接入 <Hero slot="hero" />、统一标题、复用排序与清理冗余媒体查询
```

### 并行示例：User Story 3

```text
T014：在 src/content.config.ts 接入 ≤ 5 MB 构建期源图校验
T015：在 content/README.md 更新画廊体积上限至 ≤ 5 MB
T016：在 src/components/Gallery.astro 实现 720px WebP 缩略图派生与原生链接渐进增强结构
# 随后顺序执行：
T017：在 src/components/Gallery.astro 实现防错位灯箱脚本与响应式样式
```

### 并行示例：User Story 4

```text
T018：在 src/components/TeacherCard.astro 渲染招生徽标与 <576px 纵向排布（须在 T009 后执行）
T019：清理 content/teachers/*/*.svg 全部 4 个教师占位头像
T020：在 src/components/StudentGroup.astro 为 TBD 标签追加低权重虚线弱化样式
```

---

## 实施策略

### MVP 优先（先完成 User Story 1）

1. 完成 **Phase 1：初始化准备**（`T001`–`T002`）
2. 完成 **Phase 2：基础底座**（`T003`–`T005`）
3. 完成 **Phase 3：User Story 1**（`T006`–`T010`）
4. **阶段暂停并验收**：运行 `astro check`、`npm test`、`astro build`，核验通栏 Hero、零位移顶栏、`News` 子路径高亮与短页页脚贴底。

### 渐进式交付

1. 初始化 + 基础底座 → 共享纯函数、全站基础样式与 Hero 插槽就绪
2. 交付 **User Story 1（P1）** → 通栏 Hero、零位移毛玻璃顶栏、区块强调竖条与教师卡悬停（MVP）
3. 交付 **User Story 2（P1）** → `780px` 舒适阅读宽、零 JS 静态目录、阅读时长与 `Newer`/`Older` 导航
4. 交付 **User Story 3（P1）** → `≤ 5 MB` 构建校验、`720px` WebP 缩略图、常驻图注与渐进增强循环灯箱
5. 交付 **User Story 4（P2）** → `PhD Advisor`/`Master's Advisor` 徽标、洁净占位头像与 `TBD` 弱化
6. 完成 **Phase 7：收尾清理** → 统一论文排序、死代码与文案修正、`tests/p0-polish.test.mjs` 及九档视口与折行边界真实 Chromium 验收

---

## 注意事项

- 标记 `[P]` 的任务修改不同文件且无未完成前置依赖，可安全并行。
- 不得修改 `tests/news-widgets.test.mjs`；`src/pages/news/[...id].astro` 严禁新增 `<script>` 块，确保既有 27 条新闻控件测试 100% 通过。
- 严禁在 `html`、`body`、`.site-main` 或 `.container` 上添加 `overflow-x: hidden` 或 `overflow-x: clip`（Constitution VI）。
- 浏览器视觉与布局验收统一使用 Trae 自带浏览器完成，**禁止/无需下载 Chromium**；命令行验收仅执行 `ASTRO_TELEMETRY_DISABLED=1 npm run check`、`npm test` 与 `ASTRO_TELEMETRY_DISABLED=1 npm run build`。
- 建议按阶段或逻辑任务组小步提交，并在每个检查点独立核验对应用户故事。

---

## Phase 8: Convergence

> **验证约定**：本阶段改动完成后，命令行仅运行 `ASTRO_TELEMETRY_DISABLED=1 npm run check`、`npm test` 与 `ASTRO_TELEMETRY_DISABLED=1 npm run build`；浏览器交互与布局复验使用 Trae 自带浏览器完成，无需下载 Chromium。

- [x] T027 Remove `position: relative` from `.gallery-dialog` in `src/components/Gallery.astro` so native `dialog:modal` preserves viewport-fixed top-layer centering when opened from the scrolled Gallery section per FR-010 (contradicts)
- [x] T028 Bind lightbox `ArrowLeft`/`ArrowRight` handling on `document` (guarded by `dialog.open`) and invalidate `loadToken` on the `dialog` `close` event in `src/components/Gallery.astro` so keyboard navigation continues working after clicking non-focusable dialog content and `Esc` cancels in-flight preloads per FR-010 (partial)
- [x] T029 Replace `overflow: hidden` with `overflow-y: auto` on `.gallery-dialog` in `src/components/Gallery.astro` so long captions, metadata, and mobile bottom controls are never clipped on short viewports per FR-010 (partial)
- [x] T030 Add `grid-column: 2` to `.news-pager__link--older` on desktop (`≥576px`, resetting to `grid-column: auto` at `max-width: 575.98px`) in `src/pages/news/[...id].astro` so `Older →` stays aligned in the right column when `newerArticle` is absent on the newest article per FR-008 (partial)
