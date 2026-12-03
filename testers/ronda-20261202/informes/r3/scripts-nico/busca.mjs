export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500}); await L.clic(page,'Empezar ejercicio',{w:1500});
  for(const q of ['(((','.*','🏋️',' ','PRESS BANCA','press banca','plancha']){ await L.setVal(page,'Buscar ejercicio o implemento',q); await page.waitForTimeout(600);
    const t=await L.texto(page); const i=t.lastIndexOf('Pecho\n'); console.log('>>',JSON.stringify(q),'::',t.slice(i).replace(/\n+/g,' ').slice(0,260)); }
};
