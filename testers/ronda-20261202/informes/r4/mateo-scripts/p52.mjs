export default async (page,L)=>{
 await L.abrirEjercicio(page,'Plancha','Plancha isométrica abdominal');
 await L.series(page,['0:45','40','35'],{campo:'Segundos de la serie', descanso:60000}).catch(e=>console.log('E',e.message.split('\n')[0]));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(e=>e.getAttribute('aria-label')+'='+e.value)));
 let t=await L.texto(page); console.log(t.slice(t.indexOf('En curso')));
}
