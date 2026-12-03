export default async (page,L)=>{
 await L.clic(page,/Seguir donde lo dejé|Empezar/,{w:1200});
 const f=page.getByPlaceholder('—');
 for (const [i,v] of [[0,'174,5'],[1,'64'],[2,'68']]) { await f.nth(i).click(); await f.nth(i).fill(v); }
 await page.waitForTimeout(500);
 console.log((await L.modal(page)).slice(-200));
 const vals = await f.evaluateAll(els=>els.map(e=>e.value)); console.log('vals',vals);
 await L.shot(page,'01-estatura-decimal');
 await L.clic(page,'Continuar',{w:1000});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,20)));
}
