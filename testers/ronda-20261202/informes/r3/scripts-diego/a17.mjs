import {irNutri,T} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await page.getByText('Buscar plato').last().click(); await page.waitForTimeout(800);
 const f=page.getByRole('textbox',{name:'Buscar plato'}).last(); await f.click(); await f.fill('pozole rojo'); await page.waitForTimeout(700);
 let t=await T(page); let i=t.lastIndexOf('Buscar plato'); console.log(t.slice(i,i+300).replace(/\n+/g,' '));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')+' dis='+b.getAttribute('aria-disabled')).filter(s=>/IA/.test(s))));
 await page.getByText(/Calcular "pozole rojo" con IA/).last().click({timeout:3000}).catch(e=>console.log('no clicable')); await page.waitForTimeout(2500);
 t=await T(page); console.log('TRAS:', t.slice(-500).replace(/\n+/g,' '));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-ia-plato.png'});
}
