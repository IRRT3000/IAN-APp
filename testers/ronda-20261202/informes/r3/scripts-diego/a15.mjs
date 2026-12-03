import {irEntrenos,T} from './lib.mjs';
export default async (page)=>{ await irEntrenos(page);
 await page.getByText('Cardio',{exact:true}).first().click(); await page.waitForTimeout(1000);
 let t=await T(page); let i=t.lastIndexOf('Cardio'); console.log(t.slice(i-50,i+1500));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,[role=button],button,[role=radio]')].map(b=>(b.getAttribute('aria-label')||b.innerText||b.placeholder||'').replace(/\n/g,' ')).filter(Boolean).slice(-30)));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-cardio.png'});
}
