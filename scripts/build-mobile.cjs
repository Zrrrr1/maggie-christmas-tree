const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8')
  .replace('<body>','<body data-layout="mobile">')
  .replace('<title>TO:Maggie · Christmas Tree</title>','<title>TO:Maggie · 手机版圣诞树</title>');
fs.writeFileSync(path.join(root,'mobile.html'),html);
console.log('Mobile HTML ready: mobile.html');
