export default async (page,L)=>{
  await L.clic(page,'Empezar',{w:1200});
  const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Empezar')>0?0:0).split('\n').slice(-60).join('\n'));
  console.log(await L.botones(page,30));
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(i=>i.getAttribute('aria-label')+'|'+i.placeholder+'|'+i.type)));
};
