import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isNavItemActive,
  sortNewsEntries,
  sortPublications,
  estimateReadingMinutes,
  assertGalleryImageSize,
  MAX_GALLERY_IMAGE_BYTES,
} from '../src/utils.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/* ------------------------------------------------------------------ *
 * 导航高亮：子路径部署（base: /nlp-home）与根路径部署（base: /）
 * ------------------------------------------------------------------ */

test('isNavItemActive：子路径部署下的精确 / 前缀 / 嵌套 / 非匹配', () => {
  // Home 为精确匹配，子页面不高亮
  assert.equal(isNavItemActive('/nlp-home/', '/nlp-home/', true), true);
  assert.equal(isNavItemActive('/nlp-home', '/nlp-home/', true), true);
  assert.equal(isNavItemActive('/nlp-home/news/', '/nlp-home/', true), false);

  // News 及其全部嵌套子路径
  assert.equal(isNavItemActive('/nlp-home/news/', '/nlp-home/news/'), true);
  assert.equal(
    isNavItemActive('/nlp-home/news/self-taught-rlvr-2026/', '/nlp-home/news/'),
    true,
  );
  assert.equal(isNavItemActive('/nlp-home/news/subdir/probe/', '/nlp-home/news/'), true);
  assert.equal(isNavItemActive('/nlp-home/newsletter/', '/nlp-home/news/'), false);

  // 各栏目互不误判
  assert.equal(isNavItemActive('/nlp-home/team/', '/nlp-home/news/'), false);
  assert.equal(isNavItemActive('/nlp-home/team/', '/nlp-home/team/'), true);
  assert.equal(
    isNavItemActive('/nlp-home/publications/', '/nlp-home/publications/'),
    true,
  );
});

test('isNavItemActive：根路径部署形态', () => {
  assert.equal(isNavItemActive('/', '/', true), true);
  assert.equal(isNavItemActive('/news/', '/', true), false);
  assert.equal(isNavItemActive('/news/', '/news/'), true);
  assert.equal(isNavItemActive('/news/subdir/probe/', '/news/'), true);
  assert.equal(isNavItemActive('/team/', '/news/'), false);
});

/* ------------------------------------------------------------------ *
 * 新闻与论文排序
 * ------------------------------------------------------------------ */

test('sortNewsEntries：日期降序 + id 升序 tiebreak + 不修改原数组', () => {
  const entries = [
    { id: 'b', data: { date: new Date('2026-01-01') } },
    { id: 'a', data: { date: new Date('2026-03-01') } },
    { id: 'c', data: { date: new Date('2026-01-01') } },
  ];

  const sorted = sortNewsEntries(entries);

  assert.deepEqual(sorted.map((entry) => entry.id), ['a', 'b', 'c']);
  assert.deepEqual(entries.map((entry) => entry.id), ['b', 'a', 'c']);
  assert.notEqual(sorted, entries);
});

test('sortPublications：年份降序 → 日期降序 → 标题升序 + 不修改原数组', () => {
  const items = [
    { id: '1', data: { year: 2025, date: '2025-05-01', title: 'B' } },
    { id: '2', data: { year: 2026, date: '2026-01-01', title: 'A' } },
    { id: '3', data: { year: 2025, date: '2025-07-01', title: 'C' } },
    { id: '4', data: { year: 2025, title: 'D' } },
    { id: '5', data: { year: 2025, date: '2025-07-01', title: 'A' } },
  ];

  const sorted = sortPublications(items);

  assert.deepEqual(sorted.map((item) => item.id), ['2', '5', '3', '1', '4']);
  assert.deepEqual(items.map((item) => item.id), ['1', '2', '3', '4', '5']);
  assert.notEqual(sorted, items);
});

/* ------------------------------------------------------------------ *
 * 阅读时长估算
 * ------------------------------------------------------------------ */

test('estimateReadingMinutes：空值与非字符串返回 1', () => {
  assert.equal(estimateReadingMinutes(undefined), 1);
  assert.equal(estimateReadingMinutes(''), 1);
  assert.equal(estimateReadingMinutes('   \n  '), 1);
  assert.equal(estimateReadingMinutes(42), 1);
});

test('estimateReadingMinutes：中文 / 英文 / 中英混合换算', () => {
  assert.equal(estimateReadingMinutes('好'.repeat(375)), 1);
  assert.equal(estimateReadingMinutes('好'.repeat(376)), 2);
  assert.equal(estimateReadingMinutes('word '.repeat(200)), 1);
  assert.equal(estimateReadingMinutes('word '.repeat(201)), 2);
  assert.equal(estimateReadingMinutes(`${'好'.repeat(375)} ${'word '.repeat(200)}`), 2);
});

test('estimateReadingMinutes：剔除代码块 / 注释 / 图片 / 链接 URL / 表格分隔行 / ::: 围栏', () => {
  const codeBlock = `正文\n\`\`\`js\n${Array.from(
    { length: 400 },
    (_, i) => `const value${i} = 1;`,
  ).join('\n')}\n\`\`\`\n`;
  assert.equal(estimateReadingMinutes(codeBlock), 1);

  const tildeBlock = `正文\n~~~\n${'代'.repeat(800)}\n~~~\n`;
  assert.equal(estimateReadingMinutes(tildeBlock), 1);

  const comment = `文字<!-- ${'注'.repeat(800)} -->`;
  assert.equal(estimateReadingMinutes(comment), 1);

  const image = `![${'图'.repeat(800)}](https://example.com/photo.jpg)`;
  assert.equal(estimateReadingMinutes(image), 1);

  const linkUrl = `[链接文字](https://example.com/${Array.from(
    { length: 400 },
    (_, i) => `p${i}`,
  ).join('/')})`;
  assert.equal(estimateReadingMinutes(linkUrl), 1);

  const table = `| 名称 | 数值 |\n| --- | --- |\n| 甲 | 1 |`;
  assert.equal(estimateReadingMinutes(table), 1);

  const directive = `:::table header="${'w '.repeat(400)}"\n正文\n:::\n`;
  assert.equal(estimateReadingMinutes(directive), 1);
});

/* ------------------------------------------------------------------ *
 * 画廊源图体积校验
 * ------------------------------------------------------------------ */

test('assertGalleryImageSize：精确 5 MB 边界通过、超限拒收并给出路径与体积', () => {
  assert.equal(MAX_GALLERY_IMAGE_BYTES, 5 * 1024 * 1024);
  assert.doesNotThrow(() =>
    assertGalleryImageSize('content/gallery/01-x/a.jpg', MAX_GALLERY_IMAGE_BYTES),
  );

  assert.throws(
    () => assertGalleryImageSize('content/gallery/01-x/a.jpg', MAX_GALLERY_IMAGE_BYTES + 1),
    (error) => {
      assert.match(error.message, /content\/gallery\/01-x\/a\.jpg/);
      assert.match(error.message, /5242881 字节/);
      assert.match(error.message, /超过画廊源图单张上限/);
      return true;
    },
  );
});

test('仓库全部画廊源图单张均不超过 5 MB', () => {
  const galleryDir = join(ROOT, 'content/gallery');
  const images = [];
  for (const entry of readdirSync(galleryDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const file of readdirSync(join(galleryDir, entry.name))) {
      if (/\.(jpe?g|png|webp)$/i.test(file)) {
        images.push(join(galleryDir, entry.name, file));
      }
    }
  }

  assert.ok(images.length > 0, 'content/gallery 下应存在图片');
  for (const image of images) {
    const size = statSync(image).size;
    assert.ok(
      size <= MAX_GALLERY_IMAGE_BYTES,
      `${image} 体积 ${size} 字节，超过 5 MB 上限`,
    );
  }
});

/* ------------------------------------------------------------------ *
 * 教师占位 SVG 洁净度
 * ------------------------------------------------------------------ */

test('4 个教师占位 SVG 无 "Photo coming soon"、无双层描边、无根 role="img"', () => {
  const svgs = [
    'content/teachers/01-lin-zheng/lin-zheng.svg',
    'content/teachers/02-fu-peng/fu-peng.svg',
    'content/teachers/03-wu-dayan/wu-dayan.svg',
    'content/teachers/04-gu-jingzi/gu-jingzi.svg',
  ];

  for (const relativePath of svgs) {
    const text = readFileSync(join(ROOT, relativePath), 'utf8');
    assert.ok(!text.includes('Photo coming soon'), `${relativePath} 仍含占位文案`);
    assert.ok(!text.includes('stroke="#cfe1ee"'), `${relativePath} 仍含内层描边矩形`);
    const rootTag = /<svg\b[^>]*>/.exec(text)?.[0] ?? '';
    assert.ok(!/role="img"/.test(rootTag), `${relativePath} 根标签仍含 role="img"`);
    assert.match(text, /width="480"/);
    assert.match(text, /height="600"/);
  }
});
