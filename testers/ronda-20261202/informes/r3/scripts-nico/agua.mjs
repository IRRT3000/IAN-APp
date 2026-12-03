export default async (page,L)=>{
  await L.clic(page,'Registrar',{w:1000});
  const b=page.getByText('250 ml',{exact:true}).last();
  for(let i=0;i<8;i++) await b.click({delay:0});
  await page.waitForTimeout(1500);
  let t=await L.texto(page); console.log('tras 8 toques:', (t.match(/[\d.,]+ ?m?l? de 2,5 L/g)||[]).join(' | '));
  let s=await L.ls(page); for(const k in s) if(/agua/i.test(k)) console.log(k,s[k].slice(0,600));
  await L.shot(page,'03-agua-toques');
  // otra cantidad
  await page.getByText('Otra cantidad',{exact:true}).last().click(); await page.waitForTimeout(900);
  t=await L.texto(page); console.log(t.slice(-900));
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
};
