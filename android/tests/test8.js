// Adjuntos: varias fotos y documentos en un mensaje.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:400,height:850}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{ window.__bodies=[]; window.__picks=[];
  window.Android={hasKey:()=>true,getWorkspace:()=>"",locate(){},speak(){},stopSpeak(){},cancel(){},setLang(){},
   takePhoto(){}, pickPhoto(){},
   pickFiles(img){ __picks.push(img); setTimeout(async()=>{
     // foto grande (3000x2000) generada con canvas, PDF mínimo, texto con acentos, y un .docx no admitido
     const c=document.createElement("canvas"); c.width=3000; c.height=2000; const g=c.getContext("2d"); g.fillStyle="#c33"; g.fillRect(0,0,3000,2000); g.fillStyle="#fff"; g.font="300px sans-serif"; g.fillText("Louvre",600,1100);
     const png=c.toDataURL("image/png").split(",")[1];
     onFile("IMG_001.png","image/png",png); onFile("Screenshot.jpg","image/jpeg+scaled",c.toDataURL("image/jpeg",0.5).split(",")[1]);
     if(!img){
       onFile("Entradas Louvre.pdf","application/pdf",btoa("%PDF-1.4\n%fake\n"));
       onFile("notas.txt","text/plain",btoa(unescape(encodeURIComponent("Reserva nº 123 · Café de Flore, 20:30"))));
       onFile("contrato.docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document","AAAA");
       onFileError("video.mp4","grande");
     }
     setTimeout(()=>onFilesDone(img?1:3),50);
   },30) },
   chat(id,body){ __bodies.push(JSON.parse(body)); const ev=[{type:"message_start",message:{usage:{}}},{type:"content_block_delta",index:0,delta:{type:"text_delta",text:"Recibido."}},{type:"message_delta",delta:{stop_reason:"end_turn"},usage:{}}];
     let k=0; const t=setInterval(()=>{ if(k<ev.length) aiData(id,JSON.stringify(ev[k++])); else {clearInterval(t); aiDone(id,200,"")}},3) }};
 });
 await p.goto('file://'+process.argv[2]);
 await p.evaluate(()=>show("ai"));
 await p.click('.composer [data-ai="photo"]'); await p.waitForTimeout(300); await p.screenshot({path:process.argv[3]+'/att0.png'});
 await p.click('[data-ai="docs"]'); await p.waitForFunction(()=>AI.att.length===4&&!AI.attLoading&&!AI.attWaiting,null,{timeout:8000});
 await p.evaluate(()=>onPhoto(btoa("jpegfalso")));  // foto de la cámara
 console.log('adjuntos:',await p.evaluate(()=>AI.att.map(a=>a.kind+":"+a.name+(a.data?" b64="+a.data.length:"")+(a.text?" txt="+JSON.stringify(a.text):"")).join(" | ")));
 const dims=await p.evaluate(()=>new Promise(r=>{const im=new Image(); im.onload=()=>r(im.width+"x"+im.height); im.onerror=()=>r("error"); im.src="data:image/jpeg;base64,"+AI.att.find(a=>a.name==="IMG_001.png").data}));
 console.log('foto reducida a',dims);
 await p.screenshot({path:process.argv[3]+'/att1.png'});
 await p.click('#attach [data-ai="unattach"][data-i="4"]');  // quito la foto de la cámara
 await p.fill('#q','¿A qué hora es mi entrada?'); await p.click('#sendBtn'); await p.waitForFunction(()=>!AI.busy);
 const c=await p.evaluate(()=>__bodies[0].messages[0].content.map(x=>x.type+(x.source?"/"+x.source.type+"/"+x.source.media_type:"")+(x.title?" «"+x.title+"»":"")+(x.cache_control?" [caché]":"")));
 console.log('contenido enviado:',JSON.stringify(c));
 await p.waitForTimeout(100); await p.screenshot({path:process.argv[3]+'/att2.png'});
 // segunda pregunta: los adjuntos se siguen enviando
 await p.fill('#q','¿Y la reserva del café?'); await p.click('#sendBtn'); await p.waitForFunction(()=>!AI.busy);
 console.log('2ª pregunta, bloques en 1er mensaje:',await p.evaluate(()=>__bodies[1].messages[0].content.length));
 // guardado: sin datos pesados
 console.log('guardado:',await p.evaluate(()=>JSON.stringify(store.get("aimsgs")[0].atts)), '| tamaño guardado:',await p.evaluate(()=>localStorage.getItem("aimsgs").length));
 // tras reiniciar: el historial dice que ya no están
 await p.reload(); await p.evaluate(()=>{show("ai")}); await p.fill('#q','¿Y ahora?'); await p.click('#sendBtn'); await p.waitForFunction(()=>!AI.busy);
 console.log('tras reiniciar:',await p.evaluate(()=>__bodies[0].messages[0].content.map(x=>x.type+":"+(x.text||"").split("\n").slice(1,2).join("")).join(" | ")));
 console.log('errors',errs); await b.close()})();
