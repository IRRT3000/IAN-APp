export default async (page,L)=>{
 await L.clic(page,/Seguir donde lo dejé|Empezar/,{w:1200});
 await L.escribe(page,'dd','22'); await L.escribe(page,'mm','03'); await L.escribe(page,'aaaa','2007'); await page.waitForTimeout(500);
 console.log((await L.modal(page)).slice(0,400));
 await L.clic(page,'Continuar',{w:1000});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,20)));
}
