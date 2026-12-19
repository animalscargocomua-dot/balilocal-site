// Сборка: копирует статику в assets/static, шрифты, считает версии CSS/JS
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = __dirname, out = path.join(root, 'assets', 'static');
fs.rmSync(path.join(root, 'assets'), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
fs.cpSync(path.join(root, 'public'), out, { recursive: true });
for (const pkg of ['manrope', 'golos-text']) {
  const dir = path.join('/home/claude/balilocal/node_modules/@fontsource', pkg, 'files');
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(dir, f), path.join(out, 'fonts', f));
}
const man = {};
for (const f of ['site.css', 'site.js', 'admin.css', 'admin.js']) man[f] = crypto.createHash('sha1').update(fs.readFileSync(path.join(out, f))).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(root, 'src', 'asset-manifest.json'), JSON.stringify(man));
console.log('assets ok', man);
