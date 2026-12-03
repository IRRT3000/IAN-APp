export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Materias',{exact:true}).last().click(); await page.waitForTimeout(1200);
 await page.getByText(/Crear nueva materia/).last().click(); await page.waitForTimeout(1200);
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Gestión de Materias'))); console.log(JSON.stringify(await L.botones(page,25)));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+'|'+e.getAttribute('aria-label'))));
}
