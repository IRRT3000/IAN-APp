export default async (page,L)=>{
 await L.abrirEjercicio(page,'Plancha','Plancha isométrica abdominal');
 await L.series(page,['0:45','40','35'],{campo:'Segundos de la serie', descanso:90000});
 await page.getByText(/Terminar y guardar ejercicio/).last().click(); await page.waitForTimeout(2000);
 let t=await L.texto(page); console.log(t.slice(t.indexOf('Ejercicios'), t.indexOf('Ejercicios')+150)); console.log(t.slice(t.indexOf('Hoy ·')));
 await page.screenshot({path:L.SHOTS+'/tmp-hoy-entreno.png', fullPage:true});
 const s=await L.ls(page); for(const k in s) if(/entren/i.test(k)) console.log(k, s[k].slice(0,1500));
}
