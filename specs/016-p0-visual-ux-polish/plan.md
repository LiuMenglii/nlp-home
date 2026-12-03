# Implementation Plan: 课题组主页 P0 视觉美化与核心浏览体验升级

**Branch**: `016-p0-visual-ux-polish` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/016-p0-visual-ux-polish/spec.md`

## Summary

本计划严格遵循 **Constitution v2.3.0（含原则 V「最小复杂度与防止过度工程化」与「Spec Kit 集成工具切换豁免」）**，在不改变现有纯静态 Astro 交付形态、不新增任何第三方依赖的前提下，分五个维度落地 P0 体验升级与质量门禁：

1. **首屏通栏、全局视觉层次与跨页稳定外壳（US1 / FR-001–FR-004, FR-017）**：在 `BaseLayout.astro` 的 `<main>` 内增设 `<slot name="hero" />` 使首页 `Hero.astro`（移除冗余 `.section` 类）背景与纯 CSS 低对比度点阵纹理铺满页面内容视口宽度（`clientWidth`）并与顶栏无缝衔接；通过 `html { scrollbar-gutter: stable; }` 与 `Navbar.astro` 纯 CSS `inline-grid` 叠加 `::after` 伪元素（零行盒高度漂移，并在实测阶段核对 `publications.astro` 在 `325px`/`452px` 折行边界的吸顶兼容，如有偏移同步微调对应断点/偏移）消除跨页顶栏水平位移；以 Flex 纵向外壳实现短页页脚自然贴底；升级 `Navbar.astro` 毛玻璃层次、子路径高亮（`isNavItemActive`）与 Logo 4:3 固有尺寸（`36×27`）；为 `SectionHeading.astro` 增加主题蓝竖条标识，悬停微反馈限定在 `@media (hover: hover) and (pointer: fine)` 且仅作用于 `.teacher-card`（静态 Join Us 卡片保持沉稳）。
2. **新闻长文舒适阅读、零 JS 静态目录与 `Newer`/`Older` 导航（US2 / FR-005–FR-008）**：基于 Astro + `@astrojs/markdown-satteri` 原生 `headings` 元数据，在 `src/pages/news/[...id].astro` 将正文主栏限定为 `780px`（`760–820px` 区间），传入 `description={entry.data.summary}` 并精准为中文内容节点（`<h1>`、`.news-body`、目录列表 `<ol>` 与相邻文章中文标题）标注 `lang="zh-CN"`（使 `<N> min read`、`Contents`、`← Newer`、`Older →`、`← All news` 等英文界面标签继续自然继承 `<html lang="en">`）；对包含 ≥3 个二级小节的文章，在 `≥1280px` 展示右侧吸顶静态 `Contents` 目录栏、在 `<1280px` 展示正文顶部默认收起的原生 `<details>` 折叠目录卡片；采用跨系统安全的纯 CSS 宽裕 `scroll-margin-top`（零全局脚本）、剔除代码/图片/URL/表格分隔符的 `<N> min read` 估算，以及按发布日期倒序生成的无歧义 `← Newer` / `Older →` 导航，100% 零新增客户端脚本（完全兼容 `tests/news-widgets.test.mjs`）。
3. **画廊常驻图注、渐进增强灯箱与 5 MB 构建期校验（US3 / FR-009–FR-012）**：在 `src/utils.ts` 导出轻量单图体积校验辅助函数 `assertGalleryImageSize`（上限 `5 MB` / `5,242,880` B），由 `src/content.config.ts` 的 `validateGalleryEntries()` 在构建期强制调用并由 `tests/p0-polish.test.mjs` 覆盖边界与超限拒收单测（同步更新 `content/README.md`，现有 562 KB 源图已合规无需手动重压）；在 `Gallery.astro` 中构建期派生单一清晰规格 `720px` WebP 缩略图（兼顾桌面与移动端高分屏清晰度，避免多档 `srcset` 资产膨胀，显式输出 `width`/`height`/`decoding="async"`），网格采用原生 `<a href={fullSrc}>` 渐进增强（禁用 JS 时点击直接查看原图）+ 下方全设备常驻换行图注条（带 `lang="zh-CN"`）；灯箱支持首尾循环翻页、键盘左右键、序号 `k / N`、条件日期、先展缩略图再异步换原图防“图不对文”（含竞态校验与失败兜底），移动端（`<768px`）切换按钮收敛至底部工具栏（热区 `≥ 44×44px`）不遮挡照片主体。
4. **团队成员信息清晰化（US4 / FR-013–FR-015）**：在 `TeacherCard.astro`（首页与 Team 页共享）展示既有 `advisorRole` 字段对应的 `PhD Advisor` / `Master's Advisor` 徽标，并将 `<576px` 卡片头部迭代为纵向清晰排布（姓名独占一行，职称与招生徽标位于其下自然换行）；原地清理 4 个教师占位 SVG（消除双层描边、`"Photo coming soon"` 文案与冗余 `role="img"`）；在 `StudentGroup.astro` 对精确匹配 `TBD`（忽略首尾空白）的研究方向标签继续保留展示并应用低权重虚线占位样式。
5. **一致性清理与 CI 质量门禁（FR-018）**：在 `src/utils.ts` 抽离被首页（保留 `featured` 优先分组，两组内各自排序）与 Publications 页共同复用的 `sortPublications`；删除 `index.astro` 与 `team.astro` 中冗余的 `1279.98px` 媒体查询；统一全站 `<title>` 分隔符为 `·`；修正 `content/news/homepage-relaunch.md` 过时称谓与 `content/README.md` 过期引用；在 `package.json` 增加 `"test"` 脚本并在 `.github/workflows/deploy.yml` 补齐 `pull_request` 触发（PR 仅运行 `npm run build` 验证构建，非 PR 再运行 `withastro/action@v6` 上传 Pages 产物与部署）及 `npm test` 门禁。

## Technical Context

**Language/Version**: TypeScript 5.9 (`astro check`), Astro 7.3.8, HTML5 / Modern CSS3, Node.js v22+ (CI Node 22 / Local Node 26.13.0)

**Primary Dependencies**: `astro` (`^7.3.8`, 内置 `astro:assets` + 传递依赖 `sharp`), `@astrojs/markdown-satteri` (`0.4.3`), `satteri` (`0.10.5`), `@astrojs/check` (`^0.9.10`)；**本特性零新增依赖**

**Storage**: 纯文件系统结构化内容目录 `content/`（Markdown + JSON + 图片资源），无数据库与服务器端状态

**Testing**: Node 内置测试运行器 `npm test`（`node --test tests/*.test.mjs`，含既有 `tests/news-widgets.test.mjs` 27 条 + 新增 `tests/p0-polish.test.mjs`）+ `astro check` / `astro build` CI 门禁 + 真实 Chromium 九档视口逐元素几何无破损验证（Constitution VI）

**Target Platform**: 静态 Web 站点，部署于 GitHub Pages（`site: 'https://liumenglii.github.io'`, `base: '/nlp-home'`），支持现代桌面与移动端主流浏览器（Chrome / Edge / Firefox / Safari），覆盖 `320px–1920px` 九档视口

**Project Type**: 静态学术课题组门户网站（Astro SSG）

**Performance Goals**: 首页 Gallery 网格初次加载图片总传输体积相比直接加载原图（~3.1 MB）降低 ≥ 65%（单一 `720px` WebP 缩略图预计总计 ~600 KB，降幅 ~80%）；原图仅在访客打开放大查看器时按需请求；零重型运行时 JS 包引入

**Constraints**: 严格遵守 Constitution v2.3.0（内容准确性、内容与展示分离、纯静态 GitHub Pages 交付、简洁学术化设计、最小复杂度与防止过度工程化、禁止页面级 `overflow-x: hidden/clip` 掩盖溢出、真实浏览器九档视口布局破损计数 = 0）；所有仓库画廊源图 ≤ 5 MB（构建期硬校验）；无客户端脚本降级完整可用；保持 `tests/news-widgets.test.mjs` 契约零破坏；保持 `.site-header` 渲染高度兼容并在实测阶段核对 `publications.astro` 折行边界与吸顶年份标题零遮挡

**Scale/Scope**: 5 类页面（首页、新闻列表、4 篇新闻详情含嵌套路由兼容、Team 页、Publications 页）；修改核心 `src/` 模板样式与工具、4 个教师占位 SVG、2 个内容/说明文件、1 个 CI 配置与 `package.json`，新增 1 个单元测试文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design (re-evaluated against Constitution v2.3.0).*

| 原则 | 门禁要求 | Phase 0 / 1 复核结论（Constitution v2.3.0） |
| --- | --- | --- |
| **I. 内容准确性** | 不虚构学术数据，发现过时错误及时修正 | PASS：导师 `advisorRole`、画廊 `date`/`caption`、学生 `TBD` 均来自既有 `content/`；不篡改未经课题组确认的毕业生匿名或画廊重复图注；仅修正 `homepage-relaunch.md` 中明显过时的旧称谓与过期指南引用 |
| **II. 内容与展示分离** | 日常内容更新只需改 `content/`，无需改模板 | PASS：不新增必填字段，不改动既有 schema；画廊 `≤ 5 MB` 校验复用既有 `validateGalleryEntries()`；阅读时长、TOC、相邻文章、缩略图、导师徽标、TBD 弱化全由构建期自动派生 |
| **III. 静态站点与 GitHub Pages 交付** | 纯静态构建，兼容 `.github/workflows/deploy.yml` | PASS：纯 SSG 方案；补齐 `pull_request` 校验（仅跑 `npm run build`，不上传 Pages 产物）与 `npm test` 门禁，任何构建或测试失败均阻断合入与上线 |
| **IV. 简洁学术化设计** | 克制、可读性优先、无炫酷动效或重型前端依赖 | PASS：纯 CSS 低对比度点阵、仅对教师名片在精准指针设备提供克制悬停（遵循 `prefers-reduced-motion`）、原生 `<details>` / `<a>` / `<dialog>` |
| **V. 最小复杂度与防止过度工程化（不可妥协）** | 拒绝非必要抽象、优先原生与静态能力、禁止无关重构与过度仪式化 | PASS：按 v2.3.0 主动裁剪了 3 项过度工程化倾向——① 放弃在 `BaseLayout` 引入全局 `ResizeObserver` JS，改用纯 CSS `inline-grid` 维持顶栏高度（并在实测中核对 `publications.astro` 折行边界，仅在实测发生偏移时按需微调其断点/偏移）+ 宽裕 `scroll-margin-top`；② 画廊缩略图采用单一 `720px` WebP 而非多档 `srcset` 资产翻倍；③ 仅对存在两处真实复用的 `sortNewsEntries` / `sortPublications` / `assertGalleryImageSize` 抽工具函数，不在本特性重构 `content.config.ts` YAML 解析器 |
| **VI. 无布局破损（不可妥协）** | 禁页面级 `overflow-x: hidden/clip`；九档视口真实浏览器逐元素检查 | PASS：通栏 Hero 使用语义 `<slot name="hero">` 而非 `100vw` 破框；`scrollbar-gutter: stable` 零溢出；极窄屏 `TeacherCard`、新闻主栏 `min-width: 0`、`publications.astro` 折行边界与移动端灯箱底部控制栏全部纳入契约与 `quickstart.md` 验收 |

**门禁结论**：全部 6 项核心原则（含 v2.3.0 防过度工程化与集成工具切换豁免）均 **PASS**，无任何违例或需豁免项。

## Project Structure

### Documentation (this feature)

```text
specs/016-p0-visual-ux-polish/
├── spec.md                              # 特性需求与验收标准（已澄清修订）
├── plan.md                              # 本文件（实施计划，对齐 Constitution v2.3.0）
├── research.md                          # Phase 0 技术调研与防过度工程化决策记录
├── data-model.md                        # Phase 1 数据与派生视图模型
├── quickstart.md                        # Phase 1 端到端验证指南
├── checklists/
│   ├── requirements.md                  # 规格质量检查清单
│   └── deep-review.md                   # 深度需求评审清单
└── contracts/
    └── ui-layout-contracts.md           # Phase 1 页面/组件/几何契约
```

### Source Code (repository root)

```text
.github/workflows/
└── deploy.yml                           # 补齐 pull_request 触发（PR 仅跑 npm run build 不上传产物/不部署）与 npm test 门禁

package.json                             # 新增 "test": "node --test tests/*.test.mjs"

content/
├── README.md                            # 同步画廊源图上限为 ≤ 5 MB，清理已过期的 content-review.md 误导引用
├── news/
│   └── homepage-relaunch.md             # 修正旧称谓「认知智能生成研究组」→「认知智能生成课题组」、「加入我们」→「Join Us」
└── teachers/
    ├── 01-lin-zheng/lin-zheng.svg       # 移除双层描边、"Photo coming soon" 与多余 role="img"，改为整洁姓氏徽章
    ├── 02-fu-peng/fu-peng.svg           # 同上
    ├── 03-wu-dayan/wu-dayan.svg         # 同上
    └── 04-gu-jingzi/gu-jingzi.svg       # 同上

src/
├── content.config.ts                    # validateGalleryEntries() 调用 assertGalleryImageSize 强制校验单张画廊源图 ≤ 5 MB
├── utils.ts                             # 新增 isNavItemActive / estimateReadingMinutes / sortNewsEntries / sortPublications / assertGalleryImageSize
├── styles/
│   └── global.css                       # scrollbar-gutter: stable、smooth scroll、sticky footer Flex、Inter 本地回退注释
├── components/
│   ├── BaseLayout.astro                 # <main class="site-main"> 承载 <slot name="hero" /> + .container，短页页脚贴底
│   ├── Navbar.astro                     # 半透明毛玻璃、子路径高亮、inline-grid 零位移零高度漂移、Logo 36×27
│   ├── Hero.astro                       # 移除 .section 类，全视口通栏布局 + 内层 .container 对齐 + 纯 CSS 点阵微纹理
│   ├── SectionHeading.astro             # 标题左侧主题色强调竖条
│   ├── Gallery.astro                    # 单一 720px WebP 缩略图、<a href> 渐进增强、下方常驻中文图注、防错位预加载与移动端底部控制栏
│   ├── TeacherCard.astro                # 展示 advisorRole 徽标、精准指针设备悬停微反馈、<576px 纵向清晰排布
│   └── StudentGroup.astro               # 精确匹配 TBD（去首尾空白）继续保留展示并追加 .direction-tag--placeholder 弱化样式
└── pages/
    ├── index.astro                      # <Hero slot="hero" />、复用 sortNewsEntries 与 sortPublications、统一标题分隔符 ·、删冗余 1279.98px 媒体查询
    ├── team.astro                       # 删冗余 1279.98px 媒体查询
    ├── publications.astro               # 复用 sortPublications（如实测顶栏折行边界偏移则同步微调断点/吸顶 top）
    └── news/
        ├── index.astro                  # 复用 sortNewsEntries
        └── [...id].astro                # description={summary}、中文内容节点 lang="zh-CN"、780px 限宽主栏、≥3 h2 零 JS 静态目录、宽裕纯 CSS 锚点偏移、阅读时长、Newer/Older 导航

tests/
├── news-widgets.test.mjs                # 既有 27 条回归保护（不改动）
└── p0-polish.test.mjs                   # 新增：纯函数单测、assertGalleryImageSize 边界/超限拒收与仓库画廊源图 ≤ 5 MB 检查、占位 SVG 清理检查
```

**Structure Decision**: 延续既有单项目 Astro 静态站点目录结构，不新增抽象层、目录层级或外部依赖，所有变更均以最小侵入方式落位。

## Complexity Tracking

*无 Constitution v2.3.0 违例；本计划已按原则 V 主动剔除全局 `ResizeObserver` 脚本、多档 `srcset` 缩略图与 `content.config.ts` YAML 解析器重构等非必要工程复杂度。*
