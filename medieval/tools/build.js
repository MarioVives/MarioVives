// Assemble src/ en un seul fichier jouable : node tools/build.js
const fs = require('fs'), p = require('path'), s = f => fs.readFileSync(p.join(__dirname, '../src', f), 'utf8');
fs.writeFileSync(p.join(__dirname, '../hautgarde.html'), s('shell.html').replace('/*CSS*/', () => s('style.css')).replace('/*JS*/', () => ['data', 'engine', 'draw', 'art', 'audio', 'ui'].map(f => s(f + '.js')).join('\n')));
