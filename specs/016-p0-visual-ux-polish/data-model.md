# Data Model: 课题组主页 P0 视觉美化与核心浏览体验升级

**Branch**: `016-p0-visual-ux-polish` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

本特性**不新增、不破坏**任何既有 `content/` 集合的数据字段或维护契约（严格遵守 Constitution II「内容与展示分离」与 Constitution V「最小复杂度」）。所有新增展示信息均在构建期从既有结构化内容派生，并在既有 `validateGalleryEntries()` 中补齐单张源图 `≤ 5 MB` 的构建期校验。

---

## 1. 新闻文章与派生视图模型（News Article & Derived View Model）

**数据来源**：`content/news/**/*.md`（Collection `news`，见 `src/content.config.ts`）

### 既有源字段（只读，不变）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 是（glob 自动生成） | 路由 slug，支持嵌套路径（如 `self-taught-rlvr-2026`、`subdir/probe`） |
| `data.title` | `string` | 是 | 文章标题 |
| `data.date` | `Date` | 是 | 发布日期（`YYYY-MM-DD`） |
| `data.summary` | `string` | 是 | 一句话摘要（≤200 code points），同时输出为详情页 `<meta name="description">` |
| `body` | `string \| undefined` | 否 | 原始 Markdown 正文 |

### 构建期派生属性（仅用于 `src/pages/news/[...id].astro`）

| 派生字段 | 类型 | 计算规则 | 校验 / 边界规则 |
| --- | --- | --- | --- |
| `readingMinutes` | `number` | `estimateReadingMinutes(body)`：剔除围栏代码块、HTML 注释、Markdown 图片、链接 URL（保留文本）、表格分隔行与 `:::` 指令围栏后，按 `CJK 字符数 / 375 + 拉丁词数 / 200` 向上取整 | 空正文或非字符串安全返回 `1`；展示为 `${readingMinutes} min read`（仅详情页展示） |
| `tocHeadings` | `Array<{ slug: string; text: string }>` | 取 `await render(entry)` 返回的 `headings.filter((h) => h.depth === 2)` | 仅 `tocHeadings.length >= 3` 时 `hasToc = true`；`< 3` 时不渲染目录 DOM |
| `newerArticle` | `{ id: string; title: string } \| null` | 全部新闻按 `sortNewsEntries`（`date` 降序，`id` 升序 tiebreak）排列后的 `sorted[i - 1]`（发布时间更新） | 最新一篇为 `null`（不渲染 `Newer` 槽位） |
| `olderArticle` | `{ id: string; title: string } \| null` | 同一排序序列中的 `sorted[i + 1]`（发布时间更早） | 最早一篇为 `null`（不渲染 `Older` 槽位） |

---

## 2. 活动画廊条目与派生缩略图模型（Gallery Entry & Derived Thumbnail）

**数据来源**：`content/gallery/<nn-slug>/index.md` + 同目录源图（Collection `gallery`，上限 12 条）

### 既有源字段（schema 不变；构建期新增 ≤ 5 MB 体积硬校验）

| 字段 | 类型 | 必填 | 约束 |
| --- | --- | --- | --- |
| `id` | `string` | 是 | 目录序号前缀（`01-`…`12-`），字典序即展示顺序 |
| `data.image` | `ImageMetadata` | 是 | 源图文件；单张体积 MUST ≤ `5 MB`（`5,242,880` 字节），由 `validateGalleryEntries()` 在构建期强制校验 |
| `data.caption` | `string` | 是 | 中文活动图注（允许不同活动复用相同图注），用于网格常驻图注、图片 `alt` 与灯箱图注 |
| `data.date` | `string \| undefined` | 否 | 可选活动日期字符串（如 `"2026-11"`、`"2024-06-23"`） |

### 构建期派生属性与灯箱交互状态（仅用于 `src/components/Gallery.astro`）

| 属性 | 类型 | 生成 / 状态规则 |
| --- | --- | --- |
| `thumb` | `{ src: string; width: number; height: number }` | 构建期调用 `getImage({ src: photo.data.image, width: 720, format: 'webp', quality: 75 })` 派生单一清晰规格轻量化缩略图 |
| `fullSrc` | `string` | `photo.data.image.src`（置于网格原生 `<a href={fullSrc}>`，禁用 JS 时直接打开原图，启用 JS 时按需加载至灯箱） |
| `index` | `number` | `0 .. photos.length - 1` 零基索引；展示序号为 `${index + 1} / ${photos.length}` |

### 灯箱客户端状态机（`<dialog>`）

```text
Closed ──(click gallery-item[k], preventDefault)──▶ Open(currentIndex = k, loadToken = ++t)
Open(k) ──(click prev / ArrowLeft, total > 1)────▶ Open((k - 1 + total) % total, loadToken = ++t)
Open(k) ──(click next / ArrowRight, total > 1)───▶ Open((k + 1) % total, loadToken = ++t)
Open(k) ──(click close / backdrop / Escape)──────▶ Closed (原生焦点回归触发链接)
```

- 每次进入 `Open(k, t)` 时：立即将灯箱 `<img>` 切换为已缓存的 `thumbSrc`（并更新图注、日期、序号 `k + 1 / N`），防止慢网残留旧图；同时预加载 `fullSrc`，仅当 `t === loadToken` 时替换为高清大图；加载失败时保持缩略图可见且不报错。
- 当 `photos.length <= 1` 时，上下翻页按钮不渲染，方向键操作直接忽略。
- 当 `date` 为空字符串或未定义时，日期节点保持 `hidden`，不显示日期与分隔符。

---

## 3. 教师档案与占位头像资产（Teacher Profile & Placeholder Avatar）

**数据来源**：`content/teachers/<nn-slug>/index.md` + 同目录头像文件（Collection `teachers`）

### 既有源字段（全部不变，新增前端消费 `advisorRole`）

| 字段 | 类型 | 必填 | 展示映射 |
| --- | --- | --- | --- |
| `name` | `string` | 是 | 教师姓名（`<h3>`） |
| `title` | `string` | 是 | 职称（`Professor` / `Associate Professor` / `Senior Engineer`） |
| `advisorRole` | `'phd' \| 'master'` | 是 | `'phd'` → `PhD Advisor`；`'master'` → `Master's Advisor`（首页与 Team 页一致展示） |
| `directions` | `string[]` | 是 | 英文研究方向标签列表 |
| `photo` | `ImageMetadata \| null \| undefined` | 否 | 肖像或占位 SVG（当前 4 位为 `./<slug>.svg`） |
| `email` / `ucasProfile` / `homepage` / `bio` | 可选 | 否 | 维持既有 `detailed` / 概览卡片规则不变 |

### 占位头像资产约束（4 个既有 SVG 文件）

- 路径与画布维持不变（`480×600`）。
- MUST 不包含内部边框 `<rect ... stroke=...>`；MUST 不包含 `"Photo coming soon"` 文本；MUST 不包含冗余 `role="img"`；仅保留居中姓氏学术徽章图形。

---

## 4. 在读学生条目与 `TBD` 占位判定（Student Entry & Placeholder Classification）

**数据来源**：`content/students.json`（Collection `students`）

- 数据文件与构建期校验（`validateStudentsData`）完全不变。
- 展示层判定：`direction.trim() === 'TBD'` 命中时继续原样输出 `{direction}` 文本，并追加 `.direction-tag--placeholder` 低权重虚线占位样式；非匹配项维持既有 `.direction-tag` 样式。

---

## 5. 共享纯函数契约（`src/utils.ts`）

- `normalizePath(path: string): string`：去除末尾连续 `/`（空串归一化为 `'/'`）。
- `isNavItemActive(currentPath: string, itemHref: string, isHome = false): boolean`：
  - `isHome === true`：`normalizePath(currentPath) === normalizePath(itemHref)`
  - `isHome === false`：`current === target || current.startsWith(`${target}/`)`
- `sortNewsEntries<T extends { id: string; data: { date: Date } }>(entries: readonly T[]): T[]`：按 `date` 降序、`id` 字典序升序返回新数组，供首页、新闻列表与详情页共用。
- `sortPublications<T extends { data: { year: number; date?: string; title: string } }>(entries: readonly T[]): T[]`：按 `year` 降序 → `date ?? ''` 降序 → `title` 字典序升序返回新数组，供首页与 Publications 页共用。
- `estimateReadingMinutes(markdownBody?: string): number`：返回正整数（≥ 1）。
- `MAX_GALLERY_IMAGE_BYTES = 5 * 1024 * 1024`（`5,242,880` 字节）与 `assertGalleryImageSize(filePath: string, sizeBytes: number, maxBytes = MAX_GALLERY_IMAGE_BYTES): void`：当 `sizeBytes > maxBytes` 时抛出包含 `filePath` 与实际体积的中文错误，供 `src/content.config.ts` 的 `validateGalleryEntries()` 与 `tests/p0-polish.test.mjs` 共用。
