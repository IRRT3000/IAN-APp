const seg=async(page,L)=>{const t=await L.texto(page); const i=t.lastIndexOf('Dormiste'); return t.slice(i,i+40).replace(/\n+/g,' ');};
export default async (page,L)=>{
  let s=await L.ls(page); for(const k in s) if(/sue|anim/i.test(k)) console.log(k,s[k].slice(0,300));
  const menos=page.getByLabel('Dormir media hora menos',{exact:true}).last();
  let n=0; while(await menos.isEnabled() && n<40){ await menos.click({delay:0}); n++; } await page.waitForTimeout(800); console.log('menos x',n,await seg(page,L));
  s=await L.ls(page); for(const k in s) if(/sue|anim/i.test(k)) console.log(k,s[k].slice(0,300));
  await page.getByText('Bien',{exact:true}).last().dblclick(); await page.waitForTimeout(800);
  const t=await L.texto(page); console.log(t.slice(t.indexOf('Resumen del día'),t.indexOf('Resumen del día')+200).replace(/\n+/g,' '));
  s=await L.ls(page); for(const k in s) if(/sue|anim/i.test(k)) console.log(k,s[k].slice(0,300));
  await L.shot(page,'tmp');
};
