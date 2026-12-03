import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(18,19,50,{ai:false});
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2500);
let t=await text(page); let i=t.lastIndexOf('En curso'); console.log('LIVE:',t.slice(i,i+700).replace(/\n+/g,' | ')); await inputs(page);
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,60)).filter(Boolean)); console.log(b.slice(-16).join(' || '));
await shot(page,'tmp-live4');
for(const lab of ['Usar lo de la última vez','Volver a la sugerencia']){ const v=page.getByText(lab); if(await v.count()){ await v.last().click({force:true}); await page.waitForTimeout(900); t=await text(page); i=t.lastIndexOf('En curso'); console.log('TRAS '+lab+':',t.slice(i,i+500).replace(/\n+/g,' | ')); await inputs(page);} }
await ctx.close();
