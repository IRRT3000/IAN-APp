export default async (page,L)=>{ console.log(await L.texto(page)); console.log(JSON.stringify(await L.botones(page))); await L.shot(page,'00-inicio'); }
