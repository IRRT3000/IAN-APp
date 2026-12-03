export default async (page,L)=>{
 await L.abrirEjercicio(page,'Fondos','Fondos en paralelas para pecho');
 await L.series(page,[10,9,8],{descanso:90000});
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(1500);
 const f=page.getByPlaceholder('Buscar por ejercicio o implemento...'); await f.click(); await f.fill('Plancha'); await page.waitForTimeout(800);
 let t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Catálogo de Ejercicios'), t.lastIndexOf('Catálogo de Ejercicios')+600));
}
