import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,18,0,{ai:false});
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
const steps=JSON.parse(process.argv[2]||'[]');
for(const s of steps){ if(s[0]==='t') await typ(page,s[1],s[2]); else if(s[0]==='c') await c(page,s[1],{w:1200}); else if(s[0]==='l') {await page.getByLabel(s[1],{exact:true}).last().click(); await page.waitForTimeout(1000);} else if(s[0]==='shot') await shot(page,s[1]); }
let t=await text(page); const k=t.lastIndexOf('Físico\n'); console.log(t.slice(k>0?k+7:0).replace(/\n+/g,' | ').slice(0,3000));
await inputs(page);
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=tab]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,70)).filter(Boolean)); console.log(b.slice(-40).join(' || '));
await ctx.close();
