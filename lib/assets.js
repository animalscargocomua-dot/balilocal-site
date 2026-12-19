// Номер версии для CSS/JS: меняется при каждом изменении файла, чтобы браузер не брал старую копию
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const cache = {};
function v(name) {
  const f = path.join(__dirname, '..', 'public', name);
  try {
    const st = fs.statSync(f);
    if (!cache[name] || cache[name].m !== st.mtimeMs) cache[name] = { m: st.mtimeMs, h: crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8) };
    return `/static/${name}?v=${cache[name].h}`;
  } catch { return `/static/${name}`; }
}
module.exports = { v };
