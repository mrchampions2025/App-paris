// Traductor: dictado en español -> francés con voz francesa; dictado en francés -> español; texto con detección; turnos.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(); const p=await b.newPage({viewport:{width:400,height:850}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{ window.__log=[]; window.__bodies=[]; let lang="es-ES";
  const reply=t=>/Idioma de origen: español/.test(t)?"[fr]\nBonjour, je voudrais un café, s'il vous plaît.":/Idioma de origen: francés/.test(t)?"[es]\nClaro, ¿lo quiere para tomar aquí o para llevar?":/merci/i.test(t)?"[es]\nGracias por todo":"[fr]\nOù sont les toilettes ?";
  window.Android={hasKey:()=>true,getWorkspace:()=>"",locate(){},stopSpeak(){},cancel(){},
   setLang(l,pr){lang=l; __log.push("setLang "+l+(pr?" ("+pr+")":""))}, ttsLang(l){return 1},
   listen(){ __log.push("listen "+lang); const said=lang==="fr-FR"?"Bien sûr, sur place ou à emporter ?":"Hola, quiero un café por favor"; setTimeout(()=>onVoice(said),20) },
   speak(t,f){ __log.push("speak["+lang+"] "+t); setTimeout(()=>onSpeakDone(),20) },
   chat(id,body){ const B=JSON.parse(body); __bodies.push(B); const txt=B.messages[0].content[0].text; const r=reply(txt);
     const ev=[{type:"message_start",message:{usage:{input_tokens:300}}}].concat(r.match(/.{1,7}/gs).map(c=>({type:"content_block_delta",index:0,delta:{type:"text_delta",text:c}}))).concat([{type:"message_delta",delta:{stop_reason:"end_turn"},usage:{output_tokens:20}}]);
     let k=0; const t=setInterval(()=>{ if(k<ev.length) aiData(id,JSON.stringify(ev[k++])); else {clearInterval(t); aiDone(id,200,"")}},3) }};
 });
 await p.goto('file://'+process.argv[2]);
 await p.click('[data-ai="tr"]'); await p.waitForTimeout(200);
 await p.click('#trMicEs'); await p.waitForFunction(()=>TR.items.length===1&&!TR.items[0].pending); await p.waitForTimeout(100);
 console.log('1:',await p.evaluate(()=>JSON.stringify(TR.items[0])));
 await p.click('#trMicFr'); await p.waitForFunction(()=>TR.items.length===2&&!TR.items[1].pending); await p.waitForTimeout(100);
 console.log('2:',await p.evaluate(()=>JSON.stringify(TR.items[1])));
 await p.fill('#trq','Merci beaucoup'); await p.click('#trSend'); await p.waitForFunction(()=>TR.items.length===3&&!TR.items[2].pending);
 console.log('3:',await p.evaluate(()=>JSON.stringify(TR.items[2])));
 console.log('contexto en 3ª petición:',await p.evaluate(()=>/Frases anteriores/.test(__bodies[2].messages[0].content[0].text)), '| sin herramientas:',await p.evaluate(()=>!__bodies[0].tools));
 // turnos: yo hablo -> se lee en francés -> escucha en francés automáticamente -> se lee en español -> escucha en español
 await p.evaluate(()=>{__log.length=0; TR.auto=true}); await p.click('#trMicEs');
 await p.waitForFunction(()=>TR.items.length>=6,null,{timeout:8000}).catch(()=>{});
 await p.evaluate(()=>{TR.auto=false});
 console.log('turnos:\n  '+(await p.evaluate(()=>__log.slice(0,9).join("\n  "))));
 await p.screenshot({path:process.argv[3]+'/tr1.png'});
 await p.click('#trList [data-ai="tr-big"]'); await p.waitForTimeout(150); await p.screenshot({path:process.argv[3]+'/tr2.png'}); await p.click('#bigTr');
 // el asistente vuelve a hablar en español
 await p.evaluate(()=>{__log.length=0; AI.msgs=[{role:"assistant",text:"Hola"}]; show("ai")}); await p.click('[data-ai="read"]'); await p.waitForTimeout(100);
 console.log('asistente:',await p.evaluate(()=>__log.join(" | ")));
 console.log('gasto>0:',await p.evaluate(()=>spent>0),'| errors',errs); await b.close()})();
