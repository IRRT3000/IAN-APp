export default async (page,L)=>{
  await L.clic(page,'Registrar',{w:1000}); await L.clic(page,/^ ?Comida/,{w:1200});
  const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Nutrición\n'),t.lastIndexOf('Nutrición\n')+0)); 
  const i=t.lastIndexOf('Estudio\n'); console.log(t.slice(i+8,i+1200));
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.placeholder)));
  await L.shot(page,'tmp');
};
