import {texto,botones,cola} from './lib.mjs';
const dump=async(page)=>{ const t=await texto(page); const i=t.lastIndexOf('Primeros pasos'); console.log('-----\n'+(i>=0?t.slice(i,i+1500):t.slice(-1500))); console.log(JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')))));};
export default async (page)=>{ await page.getByText('Empezar',{exact:false}).last().click(); await page.waitForTimeout(1200);
 const f=page.getByPlaceholder('Ej. Alex, Ian, Atleta...'); await f.click(); await f.fill('Diego');
 await page.getByText('Continuar',{exact:false}).last().click(); await page.waitForTimeout(900); await dump(page);
}
