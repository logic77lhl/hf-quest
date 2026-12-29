import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const HTML = read('index.html');
const SCRIPTS = [...HTML.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
const INLINE = SCRIPTS.join('\n');
const IDS = new Set([...HTML.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));

function extractConst(name) {
  const src = INLINE;
  const start = src.indexOf(`const ${name} = [`);
  assert.ok(start >= 0, `缺少常量 ${name}`);
  const end = src.indexOf('\n];', start);
  assert.ok(end > start, '常量结尾未找到');
  return runInNewContext(src.slice(start, end + 3) + `;${name}`, {});
}
const LEVELS = extractConst('LEVELS');
const ITEMS = LEVELS.flatMap((l) => l.items || []);

test('单页 HTML 基本骨架完整', () => {
  assert.match(HTML, /<!doctype html>/i);
  assert.match(HTML, /<html[^>]+lang="zh-CN"/i);
  assert.match(HTML, /name="viewport"/);
  assert.match(HTML, /<title>[^<]+<\/title>/);
});

test('内联脚本语法合法（零构建）', () => {
  assert.equal(SCRIPTS.length, 1);
  assert.doesNotThrow(() => new Function(INLINE));
});

test('无外部脚本与外部样式表（完全自包含）', () => {
  assert.equal(/<script[^>]+src=/i.test(HTML), false);
  assert.equal(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']https?:/i.test(HTML), false);
});

test('脚本中静态 getElementById 引用的 id 均存在于 HTML', () => {
  const gets = [...new Set([...INLINE.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]))];
  assert.ok(gets.length >= 20);
  for (const id of gets) assert.ok(IDS.has(id), `缺失 id=${id}`);
});

test('页内 #锚点均可解析', () => {
  const anchors = [...HTML.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
  for (const a of anchors) assert.ok(IDS.has(a), `断锚点 #${a}`);
});

test('关卡数据非空且 id 唯一', () => {
  assert.ok(LEVELS.length >= 5);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, LEVELS.length);
});

test('关卡条目数与数量级合理', () => {
  assert.ok(ITEMS.length >= 35, `items=${ITEMS.length}`);
});

test('关卡条目 id 全局唯一', () => {
  const ids = ITEMS.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('条目基础字段齐全，扩展字段成对出现', () => {
  let withGuide = 0, withExtra = 0;
  for (const x of ITEMS) {
    for (const k of ['id', 't', 'd', 'l']) {
      assert.ok(typeof x[k] === 'string' && x[k].trim(), `${x.id}.${k}`);
    }
    assert.equal(Boolean(x.gt), Boolean(x.g), `${x.id} gt/g 应成对`);
    assert.equal(Boolean(x.xt), Boolean(x.x), `${x.id} xt/x 应成对`);
    if (x.g) { assert.ok(x.g.trim()); withGuide++; }
    if (x.x) { assert.ok(x.x.trim()); withExtra++; }
  }
  assert.ok(withGuide > 0 && withExtra > 0, `guide=${withGuide}, extra=${withExtra}`);
});

test('条目链接字段 l 仅指向站内路径或 HTTPS 外链', () => {
  for (const x of ITEMS) {
    if (x.l === undefined || x.l === '') continue;
    assert.ok(/^(\/|https:\/\/)/.test(x.l), `${x.id}:${x.l}`);
  }
});

test('无动态代码执行与硬编码 GitHub Token', () => {
  assert.equal(/(?<!\.)\beval\s*\(|new\s+Function\s*\(/.test(INLINE), false);
  assert.equal(/gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/.test(HTML), false);
});

test('Token 输入框为密码型且文档齐备', () => {
  assert.match(HTML, /id="tokenIn"[^>]*type="password"|type="password"[^>]*id="tokenIn"/);
  for (const f of ['README.md', 'LICENSE', 'SECURITY.md', 'HOW-IT-WAS-BUILT.md']) {
    assert.ok(existsSync(join(ROOT, f)), f);
  }
});
