const seg=async(page,L,m,n=500)=>{const t=await L.texto(page); const i=t.lastIndexOf(m); console.log(t.slice(i,i+n).replace(/\n+/g,' '));};
export default async (page,L)=>{
  await L.clic(page,'Estudio',{w:1500}); await L.clic(page,'Terminar',{w:1500}); await L.clic(page,'Nueva materia',{w:1000});
  await seg(page,L,'Nueva materia',500);
  const f=page.getByLabel('Nombre de la nueva materia'); await f.click(); await f.pressSequentially('📐 Cálculo diferencial e integral para ingeniería (grupo 3B) ',{delay:3});
  console.log('materia=',await f.inputValue());
  await page.keyboard.press('Enter'); await page.waitForTimeout(800); await seg(page,L,'Nueva materia',600);
};
