import {open,text} from './h.mjs';
const {ctx,page}=await open(2026,11,14,17,5);
page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1'))console.log('REQ',r.url().slice(0,60));});
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('CONSOLE',m.text().slice(0,200));});
await page.waitForTimeout(10000);
const t=await text(page); console.log(t.slice(t.indexOf('Resumen del día'),t.indexOf('Resumen del día')+300).replace(/\n/g,' | '));
await ctx.close();
