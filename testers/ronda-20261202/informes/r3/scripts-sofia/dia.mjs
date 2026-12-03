// uso: node dia.mjs D H M animo sueno aguaClicks250
import {open,tail,inputs,c,typ,ls,text,SHOT} from './h.mjs';
const [D,H,M,an,su,ag]=process.argv.slice(2).map(Number);
const {ctx,page}=await open(2026,11,D,H,M);
let t=await text(page); console.log(t.slice(0,900).replace(/\n/g,' | '));
const lbl={1:'Muy mal',2:'Mal',3:'Normal',4:'Bien',5:'Muy bien'};
if(an){ await c(page,lbl[an]); await page.waitForTimeout(500);}
if(su){ const b=page.getByLabel('Dormir media hora más'); await b.click(); await page.waitForTimeout(400);
  // default 7h; adjust
  let d=(su-7)*2; const b2=d>0?b:page.getByLabel('Dormir media hora menos'); for(let i=0;i<Math.abs(d);i++){await b2.click();await page.waitForTimeout(300);} await page.waitForTimeout(1200);
  await c(page,'Listo').catch(()=>{}); }
for(let i=0;i<ag;i++){ await c(page,'Registrar'); await c(page,'250 ml'); await page.keyboard.press('Escape'); await page.waitForTimeout(600);}
await page.waitForTimeout(800);
t=await text(page); console.log('----\n'+t.slice(0,1400).replace(/\n/g,' | '));
const s=await ls(page); console.log(s['@fitness_tracker_checkin_v1']); console.log(s['@fitness_tracker_agua_v1']);
await page.screenshot({path:'/tmp/claude-0/dia.png'});
await ctx.close();
