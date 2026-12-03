import {texto,botones} from './lib.mjs';
export default async (page)=>{ console.log((await texto(page)).slice(0,260)); console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],[role=radio],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(0,40)));
 console.log(await page.evaluate(()=>Object.keys(localStorage).join(' '))); }
