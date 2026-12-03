import {irNutri,plato,comidaManual,T,ls} from './lib.mjs';
export default async (page)=>{ await irNutri(page);
 await plato(page,'arroz con pollo','Arroz con pollo',{momento:'Comida'});
 await comidaManual(page,'Quesadillas de queso (3)','Cena',[450,24,40,22]);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(300);
 await page.getByText('+ 500 ml',{exact:true}).first().click(); await page.waitForTimeout(300);
 await page.getByText('Quesadillas de queso (3)',{exact:true}).last().click(); await page.waitForTimeout(1000);
 let t=await T(page); let i=t.lastIndexOf('Quesadillas de queso'); console.log(t.slice(i-100,i+700).replace(/\n+/g,' '));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(-10)));
 await page.screenshot({path:'../Diego-r3-capturas/tmp-editar-comida.png'});
}
