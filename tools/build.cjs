'use strict';

// 在 Node.js 中把本地脚本、样式与媒体合为一个离线文件，运行时不需要服务器。
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const out = path.join(root,'dist','reviewer-no-2.html');
const read = file => fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const types = { '.svg':'image/svg+xml','.webp':'image/webp','.woff':'font/woff','.wav':'audio/wav' };

function uri(file) {
  const type = types[path.extname(file)];
  if (!type) throw new Error('未知资源类型 ' + file);
  return 'data:' + type + ';base64,' + fs.readFileSync(path.join(root,file)).toString('base64');
}

function build() {
  const scripts = [];
  const html = read('index.html')
    .replace(/^\s*<script src="((?:src|assets)\/[a-z]+\.js)" defer><\/script>/gm, (_tag, file) => {
      scripts.push('<script>\n' + read(file).replace(/<\/script/gi,'<\\/script') + '\n</script>');
      return '';
    })
    .replace('</body>', () => scripts.join('\n') + '\n</body>')
    .replace(/<link rel="stylesheet" href="((?:style|events)\.css)">/g, (_tag, file) => '<style>\n' + read(file) + '\n</style>')
    .replace(/assets\/[a-z0-9-]+\.(?:webp|svg|woff|wav)/g, uri)
    .replace('</head>', () => '<!-- Noto Serif SC (subset)\n' + read('assets/OFL.txt').replace(/--+/g,'—') + '\n-->\n</head>');
  if (!scripts.length || /(?:href|src)="(?:src|assets)\/|url\("assets\/|Audio\('assets\//.test(html)) throw new Error('资源未完全打包');
  return html;
}

if (require.main === module) {
  const html = build();
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(out) || read('dist/reviewer-no-2.html') !== html) throw new Error('请运行 node tools/build.cjs 更新离线版');
  } else {
    fs.mkdirSync(path.dirname(out),{recursive:true});
    fs.writeFileSync(out,html,'utf8');
  }
  console.log(path.relative(root,out), Buffer.byteLength(html), 'bytes');
}
module.exports = { build };
