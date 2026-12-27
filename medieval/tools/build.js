// Assemble src/ et la bibliothèque three.js (MIT) en un seul fichier jouable : node tools/build.js
const fs = require('fs'), p = require('path'), s = f => fs.readFileSync(p.join(__dirname, '../src', f), 'utf8');
const three = '/* three.js r160, licence MIT, voir vendor/LICENSE */\n' + fs.readFileSync(p.join(__dirname, '../vendor/three.min.js'), 'utf8').replace(/<\/script/g, '<\\/script');
fs.writeFileSync(p.join(__dirname, '../hautgarde.html'), s('shell.html').replace('/*CSS*/', () => s('style.css')).replace('/*THREE*/', () => three).replace('/*JS*/', () => ['data', 'engine', 'models', 'world', 'audio', 'ui'].map(f => s(f + '.js')).join('\n')));
