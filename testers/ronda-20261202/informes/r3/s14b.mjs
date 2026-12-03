import {abrir,texto,ls,clic} from './lib-andres.mjs';
let {context,page,errs}=await abrir(new Date(2026,11,9,7,15));
await page.getByText('Registrar',{exact:true}).last().click(); await page.waitForTimeout(1000);
await page.getByText(/^Ánimo y sueño/).last().click(); await page.waitForTimeout(1000);
const st=async()=>{const t=await texto(page); return t.slice(t.indexOf('Dormiste'),t.indexOf('Dormiste')+30).replace(/\n/g,' ');};
const mas=page.getByLabel('Dormir media hora más');
for(let i=0;i<10;i++){ const s=await st(); console.log(s); if(/ 6,5 h/.test(s)) break; await mas.click(); await page.waitForTimeout(600);} 
await page.getByText('Normal',{exact:true}).click(); await page.waitForTimeout(600);
console.log((await ls(page))['@fitness_tracker_checkin_v1']);
await context.close();
