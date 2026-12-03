export default async (page,L)=>{
 await L.abrirEjercicio(page,'Plancha','Plancha isométrica abdominal');
 await L.series(page,['0:50','45','40'],{campo:'Segundos de la serie', descanso:90000});
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('Hoy ·'), t.indexOf('Hoy ·')+600));
 // Ver progreso de dominadas
 await page.getByText('Ver progreso').last().click().catch(()=>{});
}
