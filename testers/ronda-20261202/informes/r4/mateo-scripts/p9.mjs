export default async (page,L)=>{
 await L.clic(page,'Terminar mis metas',{w:1200});
 await L.escribe(page,'dd','01'); await L.escribe(page,'mm','09'); await L.escribe(page,'aaaa','2026');
 await L.clic(page,'Continuar',{w:1000});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,25)));
}
