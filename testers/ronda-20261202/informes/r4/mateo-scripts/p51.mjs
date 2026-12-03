export default async (page,L)=>{
 await L.abrirEjercicio(page,'Plancha','Plancha isométrica abdominal');
 let t=await L.texto(page); console.log(t.slice(t.indexOf('En curso')));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.placeholder+'|'+e.getAttribute('aria-label'))));
 await page.screenshot({path:L.SHOTS+'/tmp-plancha.png'});
}
