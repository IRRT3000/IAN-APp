const seg=async(page,L)=>{const t=await L.texto(page); const i=t.lastIndexOf('¿Cómo estás hoy?'); return t.slice(i,i+120).replace(/\n+/g,' ');};
export default async (page,L)=>{
  const menos=page.getByLabel('Dormir media hora menos',{exact:true}).last(), mas=page.getByLabel('Dormir media hora más',{exact:true}).last();
  await menos.click(); await page.waitForTimeout(400); console.log('menos desde vacío:',await seg(page,L));
  for(let i=0;i<60;i++) await mas.click({delay:0}); await page.waitForTimeout(800); console.log('60 x más:',await seg(page,L));
  let s=await L.ls(page); for(const k in s) if(/sue|anim/i.test(k)) console.log(k,s[k].slice(0,300));
  for(let i=0;i<70;i++) await menos.click({delay:0}); await page.waitForTimeout(800); console.log('70 x menos:',await seg(page,L));
  s=await L.ls(page); for(const k in s) if(/sue|anim/i.test(k)) console.log(k,s[k].slice(0,300));
  await page.getByText('Bien',{exact:true}).last().dblclick(); await page.waitForTimeout(800); console.log('dbl Bien:',await seg(page,L));
  s=await L.ls(page); for(const k in s) if(/sue|anim/i.test(k)) console.log(k,s[k].slice(0,300));
};
