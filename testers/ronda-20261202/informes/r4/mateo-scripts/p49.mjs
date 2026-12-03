export default async (page,L)=>{
 await L.abrirEjercicio(page,'Dominadas','Dominadas pronadas');
 await L.series(page,[6,5,4]);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('En curso')));
 await page.screenshot({path:L.SHOTS+'/tmp-dominadas.png'});
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 t=await L.texto(page); console.log('TRAS:', t.slice(t.indexOf('Hoy ·')));
}
