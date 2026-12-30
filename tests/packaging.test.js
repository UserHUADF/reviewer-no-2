'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { build } = require('../tools/build.cjs');
const root = path.resolve(__dirname,'..');

test('离线文件由当前源码生成，所有脚本与游戏媒体都已嵌入', () => {
  const html = build();
  assert.equal(fs.readFileSync(path.join(root,'dist/reviewer-no-2.html'),'utf8').replace(/\r\n/g,'\n'), html);
  assert.doesNotMatch(html, /<script\s+src=|<link rel="stylesheet"|(?:url\(|new Audio\()['"](?:assets|https?):?/i);
  for (const [mime,count] of [['image/webp',6],['audio/wav',3],['font/woff',1],['image/svg+xml',2]]) {
    assert.equal(html.split('data:' + mime + ';base64,').length - 1,count);
  }
  assert.ok(html.includes('SIL OPEN FONT LICENSE'));
});

test('页面入口和说明文件引用的本地资源存在', () => {
  const page = fs.readFileSync(path.join(root,'index.html'),'utf8');
  for (const [, file] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.resolve(root, file)), file);
  }
  for (const file of ['README.md','docs/assets.md']) {
    const full = path.resolve(root,file);
    for (const [,ref] of fs.readFileSync(full,'utf8').matchAll(/\]\(([^)]+)\)/g)) {
      if (!ref.startsWith('https://')) assert.ok(fs.existsSync(path.resolve(path.dirname(full),ref)),ref);
    }
  }
});
