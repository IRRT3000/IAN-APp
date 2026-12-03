import {open,text,inputs,shot,c,typ,ls} from './h.mjs';
const {ctx,page}=await open(14,18,0,{ai:false});
await page.getByRole('tab',{name:'Entrenos'}).or(page.getByLabel('Entrenos',{exact:true})).last().click(); await page.waitForTimeout(2500);
let t=await text(page); console.log(t.replace(/\n+/g,' | ').slice(0,3000));
const b=await page.evaluate(()=>[...document.querySelectorAll('[role=button],button,[role=tab]')].filter(e=>e.offsetParent).map(b=>((b.getAttribute('aria-label')||b.innerText||'').trim().replace(/\n/g,' ')).slice(0,70)).filter(Boolean)); console.log(b.slice(b.indexOf('Físico')+1).join(' || '));
await shot(page,'tmp-ent');
await ctx.close();
