// node prog.mjs D H M idx(0..) shot [explicar] [usar]
import {open,text,inputs,shot,c,typ,ls,gate} from './h.mjs';
const [D,H,M,I]=process.argv.slice(2,6).map(Number); const [sh,ex,us]=process.argv.slice(6);
const {ctx,page}=await open(D,H,M,{ai:false});
await page.getByLabel('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
if(process.argv[9]) { await page.getByLabel(process.argv[9]).first().click(); await page.waitForTimeout(1500);} 
const vp=page.getByText('Ver progreso',{exact:true}); console.log('ver progreso n=',await vp.count());
await vp.nth(I).click(); await page.waitForTimeout(2500);
let t=await text(page); let i=t.indexOf('Mi próxima sesión'); console.log(t.slice(Math.max(0,i-300),i+1200).replace(/\n+/g,' | '));
const el=page.getByText('Mi próxima sesión',{exact:true}).first(); if(await el.count()) await el.scrollIntoViewIfNeeded();
if(ex==='1'){ gate.open=true; await page.getByLabel('Explicar con IA mi próxima sesión').first().click(); await page.waitForTimeout(15000); gate.open=false;
  t=await text(page); i=t.indexOf('Mi próxima sesión'); console.log('EXPLICADO:',t.slice(i,i+1400).replace(/\n+/g,' | ')); }
if(sh) await shot(page,sh);
if(us==='1'){ await page.getByText('Usar en mi próxima sesión').first().click(); await page.waitForTimeout(1500); t=await text(page); i=t.indexOf('Mi próxima sesión'); console.log('USADO:',t.slice(i,i+800).replace(/\n+/g,' | ')); const o=await ls(page); for(const k in o) if(/progres/i.test(k)) console.log(k,o[k].slice(-600)); }
await ctx.close();
