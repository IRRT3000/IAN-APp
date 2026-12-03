export default async (page,L)=>{
 await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByLabel('Semana anterior').click(); await page.waitForTimeout(800);
 await page.getByLabel(/^viernes 11 de diciembre/).click(); await page.waitForTimeout(1000);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('Ejercicios'), t.indexOf('Ejercicios')+300));
 await page.locator('[role=button]',{hasText:'Añadir ejercicio'}).first().click(); await page.waitForTimeout(1500); t=await L.texto(page); console.log('MODAL:', t.slice(-600));
 const f=page.getByPlaceholder('Buscar por ejercicio o implemento...'); await f.click(); await f.fill('Dominadas'); await page.waitForTimeout(800);
 await page.getByText('Dominadas pronadas',{exact:true}).last().click(); await page.waitForTimeout(2000);
 t=await L.texto(page); console.log('LIVE:', t.slice(t.indexOf('En curso'), t.indexOf('En curso')+500));
 await L.series(page,[5,5,4]);
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 const s=await L.ls(page); const a=JSON.parse(s['@fitness_tracker_entrenamientos_v1']); console.log(a.filter(x=>/Dominadas/.test(x.ejercicio)).map(x=>[x.fecha,x.seriesDetalle.map(z=>z.repeticiones).join('/')]));
}
