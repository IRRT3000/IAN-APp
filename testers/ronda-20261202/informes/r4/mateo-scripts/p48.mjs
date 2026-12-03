export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(2000);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(2000);
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder)));
 await page.getByText('Dominadas pronadas',{exact:true}).last().click(); await page.waitForTimeout(2500);
 const t=await L.texto(page); console.log(t.slice(-1500)); console.log(JSON.stringify(await L.botones(page,40)));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder+'|'+e.getAttribute('aria-label'))));
 await page.screenshot({path:L.SHOTS+'/tmp-live.png'});
}
