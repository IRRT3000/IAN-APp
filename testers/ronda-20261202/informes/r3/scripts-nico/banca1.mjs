const seg=async(page,L,m,n=500)=>{const t=await L.texto(page); const i=t.lastIndexOf(m); console.log(t.slice(i,i+n).replace(/\n+/g,' '));};
export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500}); await seg(page,L,'Hoy ·',300);
  await L.clic(page,'Empezar ejercicio',{w:1500});
  await L.setVal(page,'Buscar ejercicio o implemento','banca'); await page.waitForTimeout(500);
  await page.getByText('Press de banca plano con barra',{exact:true}).first().click(); await page.waitForTimeout(1500);
  await seg(page,L,'En curso',600);
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
  await L.setVal(page,'Peso en kilogramos, serie 1','60'); await L.setVal(page,'Repeticiones, serie 1','10');
  await page.getByText('1',{exact:true}).last().click(); await page.waitForTimeout(800); await seg(page,L,'En curso',700);
  await page.clock.fastForward(30000); await page.waitForTimeout(500);
  // cierro a mitad
};
