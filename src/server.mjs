import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createProvider } from './provider.mjs';
import { ValidationError } from './domain.mjs';

const FILES={'/':['../public/index.html','text/html; charset=utf-8'],'/app.mjs':['../public/app.mjs','text/javascript; charset=utf-8'],'/styles.css':['../public/styles.css','text/css; charset=utf-8'],'/brief.mjs':['./brief.mjs','text/javascript; charset=utf-8'],'/domain.mjs':['./domain.mjs','text/javascript; charset=utf-8'],'/exports.mjs':['./exports.mjs','text/javascript; charset=utf-8'],'/drawings.mjs':['./drawings.mjs','text/javascript; charset=utf-8'],'/views.mjs':['../public/views.mjs','text/javascript; charset=utf-8']};
const headers={'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"};
function reply(res,status,payload,type='application/json; charset=utf-8'){
  res.writeHead(status,{...headers,'Content-Type':type});
  res.end(type.startsWith('application/json')?JSON.stringify(payload):payload);
}
async function bodyOf(req){
  if(!req.headers['content-type']?.startsWith('application/json'))throw new ValidationError('Expected JSON.');
  let data='';for await(const chunk of req){data+=chunk;if(data.length>8192)throw new ValidationError('Request too large.');}
  try{return JSON.parse(data)}catch{throw new ValidationError('Invalid JSON.');}
}
export function createApp(provider=createProvider()){
  return createServer(async(req,res)=>{
    try{
      const url=new URL(req.url,'http://localhost');
      if(req.method==='GET'&&url.pathname==='/api/status')return reply(res,200,{localAI:provider.available});
      if(req.method==='POST'&&url.pathname==='/api/propose'){
        const origin=req.headers.origin;
        if(origin&&origin!=='http://'+req.headers.host&&origin!=='https://'+req.headers.host)return reply(res,403,{error:'Cross-origin request rejected.'});
        return reply(res,200,await provider.propose(await bodyOf(req)));
      }
      if(req.method==='GET'&&Object.hasOwn(FILES,url.pathname)){
        const [file,type]=FILES[url.pathname];return reply(res,200,await readFile(new URL(file,import.meta.url)),type);
      }
      return reply(res,404,{error:'Not found.'});
    }catch(e){if(!res.headersSent)reply(res,e instanceof ValidationError?400:503,{error:e instanceof ValidationError?e.message:'Unable to generate a concept. Check the local AI service or use offline demo.'});else res.end();}
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||4177); if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error('Invalid port');
  createApp().listen(port,'127.0.0.1',()=>console.log('Inventor AI http://127.0.0.1:'+port));
}
