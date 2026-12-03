export default async (page,L)=>{
 await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 await page.getByText('Clave de Gemini').last().click(); await page.waitForTimeout(1000);
 const t=await L.texto(page); const i=t.lastIndexOf('Clave de Gemini'); console.log(t.slice(i-200, i+1200));
 const ph=await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].filter(e=>e.type!=='checkbox').map(e=>e.placeholder+' | '+e.getAttribute('aria-label')+' | '+e.type)); console.log(ph);
 console.log(JSON.stringify(await L.botones(page,10)));
}
