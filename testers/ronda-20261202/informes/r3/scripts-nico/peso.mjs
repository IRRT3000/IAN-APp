const seg=async(page,L,m,n=400)=>{const t=await L.texto(page); const i=t.lastIndexOf(m); return t.slice(i,i+n).replace(/\n+/g,' ');};
export default async (page,L)=>{
  await L.clic(page,'Físico',{w:1500}); await L.clic(page,'Anotar peso',{w:1200});
  for(const v of ['0','300,1','-71','7️⃣1']){ await L.setVal(page,'Peso en kilogramos',v); console.log(v,'->',await page.getByLabel('Peso en kilogramos').inputValue()); await page.getByText('Guardar',{exact:true}).last().click(); await page.waitForTimeout(600); console.log('  ',await seg(page,L,'Anotar peso',300)); }
  await L.clic(page,'Otro día'); console.log(await seg(page,L,'Anotar peso',500)); console.log(await page.evaluate(()=>[...document.querySelectorAll('input')].map(i=>i.getAttribute('aria-label')+'|'+i.value)));
  await L.shot(page,'tmp');
};
