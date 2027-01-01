import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const files=new Map([['','text/html'],['index.html','text/html'],['styles.css','text/css'],...['app','domain','exports','views','brief','drawings','photo','photo-schema','photo-drawing'].map(x=>[x+'.mjs','text/javascript'])]);
const port=Number(process.env.PORT||4178);
createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost'),name=url.pathname.slice(1);
 if(!files.has(name)){res.writeHead(404);res.end('Not found');return;}
 try{res.writeHead(200,{'Content-Type':files.get(name)+'; charset=utf-8','X-Content-Type-Options':'nosniff'});res.end(await readFile(new URL('../dist/'+(name||'index.html'),import.meta.url)))}catch{res.writeHead(404);res.end('Build first')};
}).listen(port,'127.0.0.1',()=>console.log('Static demo http://127.0.0.1:'+port));
