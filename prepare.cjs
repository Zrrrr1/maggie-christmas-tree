const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
let html = fs.readFileSync(path.join(root, 'original/index.html'), 'utf8');
// Keep the original geometry, shaders, timing and interactions intact.
html = html.replace('Pink Particle Tree', 'Green Particle Tree');
html = html.replace(/https:\/\/unpkg.com\/three@0.180.0\/build\//g, './vendor/three/build/');
html = html.replace(/https:\/\/unpkg.com\/three@0.180.0\/examples\/jsm\//g, './vendor/three/examples/jsm/');
html = html.replace(/    <link rel="preconnect"[^\n]*\n/g, '');
html = html.replace(/    <link href="https:\/\/fonts.googleapis.com[^\n]*\n/, '    <link rel="stylesheet" href="./fonts.css" />\n');
const palette = {
  '#06040b':'#030a07', '#1b0b18':'#0b2116', '#020106':'#010503',
  '#FF6B90':'#31C875', '#FF9FB5':'#80E8AD', '#FFE8F0':'#DEFFEA',
  '#FF9AAE':'#89EDB1', '#FFF7FB':'#F1FFF6',
  '#ffb6c8':'#9df1bc', '#ff9fb5':'#80e8ad',
  '#fff6f9':'#f2fff7', '#fff5f8':'#effff5', '#ffe9ef':'#deffea',
  '#ffdce6':'#c7ffdb', '#fff3f8':'#effff5', '#fff7fa':'#f1fff6',
  '255, 232, 240':'222, 255, 234', '255, 182, 200':'157, 241, 188',
  '255, 107, 144':'49, 200, 117', '255, 218, 229':'199, 255, 219',
  '2, 1, 6':'1, 5, 3', '20, 11, 20':'10, 23, 16', '6, 4, 11':'3, 10, 7',
  '8, 5, 11':'4, 12, 8', '9, 5, 13':'4, 14, 9', '12, 6, 16':'6, 20, 12',
  '255, 159, 181':'128, 232, 173',
};
for (const [from, to] of Object.entries(palette)) html = html.split(from).join(to);
// Neutral-green sparkle highlights; retain the original pink/red heart and gold rings.
html = html.replace('vec3(1.0, 0.8, 0.88)', 'vec3(0.72, 1.0, 0.84)');
const configMatch = html.match(/      const CONFIG = Object.freeze\((\{[\s\S]*?\n      \})\);/);
if (!configMatch) throw new Error('Original config not found');
if (!fs.existsSync(path.join(root, 'tree-config.js'))) {
  fs.writeFileSync(path.join(root, 'tree-config.js'), '// Edit colors and particle settings here, then refresh the page.\nwindow.TREE_CONFIG = ' + configMatch[1] + ';\n');
}
html = html.replace(configMatch[0], '      const CONFIG = Object.freeze(window.TREE_CONFIG);');
html = html.replace('    <script type="module">', '    <script src="./tree-config.js"></script>\n    <script type="module">');
html = html.replace("      import * as THREE from 'three';", "      import * as THREE from 'three';\n      import { addHeartName } from './heart-name.js';");
html = html.replace('      scene.add(heart.group);', '      scene.add(heart.group);\n      await addHeartName(THREE, heart.group, CONFIG.heart);');
html = html.replace('    </style>', `
      ::selection { background: #21633c; color: #f2fff7; }
      button:focus-visible, input:focus-visible { outline: 2px solid #9df1bc; outline-offset: 4px; }
      .gesture-toggle { display: none; }
      @media (max-width: 640px) {
        .gesture-toggle { display: block; position: fixed; z-index: 10; top: 22px; right: 20px; padding: 10px 12px; color: #deffea; background: #0b2116; border: 1px solid #427d56; border-radius: 8px; font: inherit; font-size: 12px; cursor: pointer; }
        .gesture-debug { display: none; top: 70px; }
        .gesture-debug.is-open { display: block; }
        .index { bottom: 140px; right: 20px; }
      }
    </style>`);
html = html.replace('    <aside class="gesture-debug"', '    <button class="gesture-toggle" id="gesture-toggle" type="button" aria-expanded="false" aria-controls="gesture-debug">手势控制</button>\n    <aside class="gesture-debug"');
html = html.replace('      // === Responsive ===', `
      const gestureToggle = document.getElementById('gesture-toggle');
      gestureToggle.addEventListener('click', () => {
        const open = document.getElementById('gesture-debug').classList.toggle('is-open');
        gestureToggle.setAttribute('aria-expanded', String(open));
        gestureToggle.textContent = open ? '收起手势' : '手势控制';
      });
      // === Responsive ===`);
html = html.replace('        camera.aspect = width / height;', '        camera.aspect = width / height;\n        camera.fov = width / height < 0.75 ? 55 : CONFIG.camera.fov;');
html = html.replace("      window.addEventListener('resize', handleResize);", "      window.addEventListener('resize', handleResize);\n      handleResize();");
fs.writeFileSync(path.join(root, 'index.html'), html);
// An offline reference page allows a direct visual comparison with the source.
let reference = fs.readFileSync(path.join(root, 'original/index.html'), 'utf8')
  .replaceAll('https://unpkg.com/three@0.180.0/build/', '../vendor/three/build/')
  .replaceAll('https://unpkg.com/three@0.180.0/examples/jsm/', '../vendor/three/examples/jsm/')
  .replace("new Audio('./bgm.mp3')", "new Audio('../bgm.mp3')")
  .replace(/    <link rel="preconnect"[^\n]*\n/g, '')
  .replace(/    <link href="https:\/\/fonts.googleapis.com[^\n]*\n/, '    <link rel="stylesheet" href="../fonts.css" />\n');
fs.writeFileSync(path.join(root, 'original/preview.html'), reference);
