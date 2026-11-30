const http=require('http'); let db={}; const subs=[];
const get=(o,parts)=>parts.reduce((a,k)=>a&&a[k],o);
const set=(o,parts,v)=>{let a=o; parts.slice(0,-1).forEach(k=>{if(typeof a[k]!=='object'||!a[k])a[k]={}; a=a[k]}); a[parts[parts.length-1]]=v};
module.exports=port=>new Promise(res=>{const s=http.createServer((q,r)=>{
 r.setHeader('Access-Control-Allow-Origin','*'); r.setHeader('Access-Control-Allow-Methods','GET,PATCH,PUT,OPTIONS'); r.setHeader('Access-Control-Allow-Headers','Content-Type');
 if(q.method==='OPTIONS'){r.end();return}
 const parts=decodeURIComponent(q.url.split('?')[0]).replace(/\.json$/,'').split('/').filter(Boolean);
 if(q.method==='GET'&&/event-stream/.test(q.headers.accept||'')){r.writeHead(200,{'Content-Type':'text/event-stream'}); r.write('event: put\ndata: '+JSON.stringify({path:'/',data:get(db,parts)??null})+'\n\n'); subs.push({r,parts}); return}
 if(q.method==='GET'){r.setHeader('Content-Type','application/json'); r.end(JSON.stringify(get(db,parts)??null)); return}
 let b=''; q.on('data',c=>b+=c); q.on('end',()=>{const d=JSON.parse(b); Object.keys(d).forEach(k=>set(db,parts.concat(k.split('/')),d[k]));
   subs.forEach(x=>x.r.write('event: patch\ndata: '+JSON.stringify({path:'/',data:d})+'\n\n')); r.end(b)});
}); s.listen(port,()=>res({db:()=>db,close:()=>{subs.forEach(x=>x.r.end());s.close()}}))});
