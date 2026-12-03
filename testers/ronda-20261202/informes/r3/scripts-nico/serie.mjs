export const seg=async(page,L,m,n=500)=>{const t=await L.texto(page); const i=t.lastIndexOf(m); console.log(t.slice(i,i+n).replace(/\n+/g,' '));};
export async function series(page,L,lista,{descanso=90000}={}){
  for(let i=0;i<lista.length;i++){ const n=i+1;
    if(!(await page.getByLabel('Repeticiones, serie '+n,{exact:true}).count())){ await page.getByText(/Agregar serie/).last().click(); await page.waitForTimeout(400);} 
    if(lista[i][0]!==null) await L.setVal(page,'Peso en kilogramos, serie '+n,lista[i][0]);
    await L.setVal(page,'Repeticiones, serie '+n,lista[i][1]);
    await page.getByText(String(n),{exact:true}).last().click(); await page.waitForTimeout(500);
    await page.clock.fastForward(descanso); await page.waitForTimeout(400);
  }
}
export async function abrirEj(page,L,q,nombre){
  await L.clic(page,'Entrenos',{w:1500});
  if(!(await page.getByText('En curso',{exact:true}).count())){ await L.clic(page,'Empezar ejercicio',{w:1500}); await L.setVal(page,'Buscar ejercicio o implemento',q); await page.waitForTimeout(500); await page.getByText(nombre,{exact:true}).first().click(); await page.waitForTimeout(1500);} 
}
