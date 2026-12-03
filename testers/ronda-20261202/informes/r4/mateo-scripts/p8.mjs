export default async (page,L)=>{
 await L.clic(page,'Terminar mis metas',{w:1200});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,25)));
}
