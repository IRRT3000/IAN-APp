export default async (page,L)=>{
  await L.clic(page,'Terminar mis metas',{w:1200});
  const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8));
  console.log(await L.botones(page,25));
};
