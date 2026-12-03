export default async (page,L)=>{
 await L.abrirEjercicio(page,'Dominadas','Dominadas pronadas');
 const t=await L.texto(page); console.log(t.slice(t.indexOf('En curso'), t.indexOf('Descanso entre')));
 console.log(JSON.stringify(await L.botones(page,12)));
 await L.shot(page,'11-objetivo-vs-sugerencia');
}
