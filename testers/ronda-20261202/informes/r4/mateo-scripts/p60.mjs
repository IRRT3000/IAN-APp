export default async (page,L)=>{
 await L.abrirEjercicio(page,'Dominadas','Dominadas pronadas');
 const t=await L.texto(page); console.log(t.slice(t.indexOf('En curso')));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')+'='+e.value+'|'+e.placeholder)));
 console.log(JSON.stringify(await L.botones(page,25)));
 await L.shot(page,'08-objetivo-hoy-dominadas');
}
