export default async (page,L)=>{
  let s=await L.ls(page); console.log(Object.keys(s)); for(const k in s) if(/agua|hidrat|water/i.test(k)) console.log(k,s[k].slice(0,700));
  await L.clic(page,'Registrar',{w:1000});
  await page.getByText('Otra cantidad',{exact:true}).last().click(); await page.waitForTimeout(700);
  const lab='Otra cantidad de agua, en mililitros, de 50 a 2000';
  for(const v of ['-500','0','99999','2🍺0','2000']){ const f=page.getByLabel(lab); await f.click(); await f.fill(v); const val=await f.inputValue(); await page.getByText('Sumar',{exact:true}).last().click(); await page.waitForTimeout(700); const t=await L.texto(page); const i=t.lastIndexOf('Agua\n'); console.log('>>',v,'campo=',val,'::',t.slice(i,i+220).replace(/\n+/g,' '));}
};
