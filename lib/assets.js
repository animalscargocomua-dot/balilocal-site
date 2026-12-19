'use strict';
// Номер версии CSS/JS считается при сборке (scripts/build.js), чтобы браузер не брал старую копию
const M = require('../src/asset-manifest.json');
function v(name) { return M[name] ? `/static/${name}?v=${M[name]}` : `/static/${name}`; }
module.exports = { v };
