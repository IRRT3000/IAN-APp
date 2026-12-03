const tail=async(page,L,n=35)=>{const t=await L.texto(page); const i=t.lastIndexOf('Paso '); console.log('---\n'+t.slice(Math.max(0,t.lastIndexOf('Estudio\n',i)+8))); console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));};
export default async (page,L)=>{
  await L.clic(page,/^(Empezar|Seguir donde lo dejé)$/,{w:1200});
  const f=page.getByLabel('Nombre o alias, opcional');
  await f.click(); await f.pressSequentially('🔥💪 Nico'+'x'.repeat(60),{delay:5});
  await tail(page,L);
  await L.clic(page,'Continuar',{w:1000}); await tail(page,L);
};
