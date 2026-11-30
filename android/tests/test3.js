const {chromium}=require('playwright'); const mock=require(require('path').join(__dirname,'fbmock.js'));
(async()=>{
 const fb=await mock(8765); const b=await chromium.launch(); const errs=[];
 const phone=async(name)=>{const c=await b.newContext({viewport:{width:400,height:850}}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(name+': '+e.message));
   await p.addInitScript(()=>{window.Android={hasKey:()=>true,getWorkspace:()=>"",locate(){},speak(){},stopSpeak(){},cancel(){},chat(){}}});
   await p.goto('file://'+process.argv[2]); return p};
 const A=await phone('A'), B=await phone('B');
 // A tiene un plan propio y una parada visitada antes de sincronizar
 await A.evaluate(()=>{const st=normStops(BASE_PLAN.stops.filter(s=>s.date==="2026-11-30")); plans.push({id:"pA",name:"Plan B lluvia",stops:st}); touch("plans","pA"); savePlans(); setPlan("pA"); done["d1a"]=true; store.set("done",done); touch("done","d1a");
   AI.msgs=[{role:"user",text:"hola desde A"},{role:"assistant",text:"¡Hola!"}]; saveChat();});
 // B tiene otro plan suyo
 await B.evaluate(()=>{const st=normStops(BASE_PLAN.stops.filter(s=>s.date==="2026-11-29")); plans.push({id:"pB",name:"Solo domingo",stops:st}); touch("plans","pB"); savePlans();});
 const code=await A.evaluate(()=>newSyncCode()); console.log('code',code);
 const conn=(p)=>p.evaluate(c=>{SY.url="http://127.0.0.1:8765"; SY.code=c; store.set("syncUrl",SY.url); store.set("syncCode",c); return syncNow()},code);
 await conn(A); await conn(B); await new Promise(r=>setTimeout(r,2500));
 const st=p=>p.evaluate(()=>JSON.stringify({plans:plans.map(x=>x.name+":"+x.stops.length).sort(),active:PLAN.name,done:Object.keys(done).filter(k=>done[k]),chat:AI.msgs.map(m=>m.text),state:SY.state}));
 console.log('A',await st(A)); console.log('B',await st(B));
 // cambio en B: marca visitada, cambia plan activo, borra plan pA
 await B.evaluate(()=>{done["d2a"]=true; store.set("done",done); touch("done","d2a"); setPlan("pB")});
 await new Promise(r=>setTimeout(r,2000)); console.log('A tras cambio en B',await st(A));
 await A.evaluate(()=>{plans=plans.filter(p=>p.id!=="pA"); savePlans(); touch("deleted","pA"); done["d1a"]=false; store.set("done",done); touch("done","d1a")});
 await new Promise(r=>setTimeout(r,2000)); console.log('B tras borrar en A',await st(B));
 // reinicio de B: lo recuerda
 await B.reload(); await new Promise(r=>setTimeout(r,1500)); console.log('B recargado',await st(B));
 await B.evaluate(()=>aiAction("cfg")); await B.waitForTimeout(500); await B.screenshot({path:process.argv[3]+'/sync.png'});
 await B.evaluate(()=>document.querySelector('#syncState').scrollIntoView()); await B.waitForTimeout(200); await B.screenshot({path:process.argv[3]+'/sync.png'});
 console.log('db keys',Object.keys(fb.db().sync[code]));
 console.log('errors',errs); fb.close(); await b.close();
})();
