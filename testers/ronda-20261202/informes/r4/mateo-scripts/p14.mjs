export default async (page,L)=>{
 await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 const t=await L.texto(page); const i=t.lastIndexOf('Estudio'); console.log(t.slice(i, i+3000));
 const ph=await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+' | '+e.getAttribute('aria-label')+' | '+e.type)); console.log(ph);
}
