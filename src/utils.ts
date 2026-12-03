/** 站内路径拼接 base 前缀（GitHub Pages 子路径部署时 URL 需带 /<repo> 前缀） */
const BASE = (import.meta.env?.BASE_URL ?? '/').endsWith('/')
  ? (import.meta.env?.BASE_URL ?? '/').slice(0, -1)
  : (import.meta.env?.BASE_URL ?? '/');

export function withBase(path: string): string {
  return `${BASE}${path}`;
}

/** 归一化路径用于当前页判断（去尾部斜杠） */
export function normalizePath(path: string): string {
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/**
 * 判断导航项是否处于激活态。
 * - Home：基于 normalizePath 的精确匹配（`/nlp-home` 与 `/nlp-home/` 等价）；
 * - 其余栏目：精确匹配或命中其嵌套子路径（如 `/news/<id>/` 仍高亮 News）。
 */
export function isNavItemActive(
  currentPath: string,
  itemHref: string,
  isHome = false,
): boolean {
  const current = normalizePath(currentPath);
  const target = normalizePath(itemHref);
  if (isHome) return current === target;
  return current === target || current.startsWith(`${target}/`);
}

/** 新闻排序：发布日期降序，同日按 entry id 升序 tiebreak；返回新数组 */
export function sortNewsEntries<T extends { id: string; data: { date: Date } }>(
  entries: T[],
): T[] {
  return [...entries].sort((a, b) => {
    const diff = b.data.date.getTime() - a.data.date.getTime();
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  });
}

/**
 * 论文排序：year 降序 → date 降序（缺省按空串最小，落到组末）→ title 字典序升序；
 * 返回新数组，不修改调用方数组。
 */
export function sortPublications<
  T extends { data: { year: number; date?: string; title: string } },
>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.data.year !== b.data.year) return b.data.year - a.data.year;
    const dateA = a.data.date ?? '';
    const dateB = b.data.date ?? '';
    if (dateA !== dateB) return dateA < dateB ? 1 : -1;
    return a.data.title < b.data.title ? -1 : a.data.title > b.data.title ? 1 : 0;
  });
}

/**
 * 估算阅读时长（分钟）：
 * 先剔除围栏代码块、HTML 注释、图片、链接 URL、表格分隔行与 `:::` 指令围栏，
 * 再按中文 375 字/分钟 + 英文 200 词/分钟折算；空值或非字符串返回 1。
 */
export function estimateReadingMinutes(markdownBody?: string): number {
  if (typeof markdownBody !== 'string' || markdownBody.trim().length === 0) {
    return 1;
  }

  const text = markdownBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\|?[\s:-]+\|[\s|:-]*$/gm, ' ')
    .replace(/^:::.*$/gm, ' ');

  const cjkCount = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latinWordCount = (text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) ?? []).length;

  return Math.max(1, Math.ceil(cjkCount / 375 + latinWordCount / 200));
}

/** 画廊源图单张体积上限：5 MB（5,242,880 字节） */
export const MAX_GALLERY_IMAGE_BYTES = 5 * 1024 * 1024;

/** 构建期画廊源图体积校验：超限抛出带文件路径与实际体积的中文错误 */
export function assertGalleryImageSize(
  filePath: string,
  sizeBytes: number,
  maxBytes: number = MAX_GALLERY_IMAGE_BYTES,
): void {
  if (sizeBytes > maxBytes) {
    const actualMB = (sizeBytes / (1024 * 1024)).toFixed(1);
    const maxMB = (maxBytes / (1024 * 1024)).toFixed(0);
    throw new Error(
      `${filePath} 的实际体积为 ${actualMB} MB（${sizeBytes} 字节），超过画廊源图单张上限 ${maxMB} MB（${maxBytes} 字节）——请压缩图片后重新放入`,
    );
  }
}
