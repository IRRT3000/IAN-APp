export default async (page,L)=>{ console.log(await L.texto(page)); console.log(await L.botones(page)); await L.shot(page,'00-inicio'); console.log(Object.keys(await L.ls(page))); };
