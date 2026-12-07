const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
fs.mkdirSync(out, { recursive: true });
const files = ['index.html', 'tree-config.js', 'heart-name.js', 'fonts.css', 'bgm.mp3', '.nojekyll'];
for (const file of files) fs.copyFileSync(path.join(root, file), path.join(out, file));
fs.cpSync(path.join(root, 'fonts'), path.join(out, 'fonts'), { recursive: true });
for (const file of ['build/three.module.js', 'build/three.core.js', 'LICENSE']) {
  const destination = path.join(out, 'vendor/three', file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, 'vendor/three', file), destination);
}
fs.cpSync(path.join(root, 'vendor/three/examples/jsm'), path.join(out, 'vendor/three/examples/jsm'), { recursive: true });
console.log('Static site ready in dist/');
