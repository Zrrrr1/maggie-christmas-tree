const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.ttf':'font/ttf','.wasm':'application/wasm','.task':'application/octet-stream','.txt':'text/plain; charset=utf-8','.json':'application/json'};
http.createServer((req,res)=>{
  let target;
  try{target=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));}catch{res.writeHead(400).end('Invalid request');return;}
  if(target!==root&&!target.startsWith(root+path.sep)){res.writeHead(403).end('Forbidden');return;}
  if(fs.existsSync(target)&&fs.statSync(target).isDirectory())target=path.join(target,'index.html');
  fs.readFile(target,(error,bytes)=>{
    if(error){res.writeHead(404).end('Not found');return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-cache','Permissions-Policy':'camera=(self), microphone=()','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'self'"});
    res.end(bytes);
  });
}).listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log(`Maggie Christmas tree: http://127.0.0.1:${process.env.PORT||4173}\nMobile: /mobile.html\nPress Ctrl+C to stop.`));
