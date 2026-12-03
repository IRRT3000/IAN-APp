const seg=async(page,L,m,n=500)=>{const t=await L.texto(page); const i=t.lastIndexOf(m); console.log(t.slice(i,i+n).replace(/\n+/g,' '));};
export default async (page,L)=>{
  await L.clic(page,'Estudio',{w:1500}); await L.clic(page,'Terminar',{w:1500});
  await L.setVal(page,'Tema estudiado','Derivadas 🤯 regla de la cadena');
  for(const m of ['0','-10','999']){ await L.setVal(page,'Minutos, otro valor',m); console.log('min',m,'->',await page.getByLabel('Minutos, otro valor').inputValue()); await page.getByText('Guardar sesión',{exact:true}).last().click(); await page.waitForTimeout(700); await seg(page,L,'Tiempo dedicado',300); }
  await L.setVal(page,'Minutos, otro valor','44');
  const ap='Regla de la cadena: (f∘g)′ = f′(g)·g′ 📚 '.repeat(160);
  await L.setVal(page,'Apuntes de la sesión',ap); console.log('apuntes len', (await page.getByLabel('Apuntes de la sesión').inputValue()).length);
  await L.clic(page,'Más o menos',{w:300});
  await page.getByText('Guardar sesión',{exact:true}).last().dblclick(); await page.waitForTimeout(2000);
  await seg(page,L,'Meta diaria',700);
  const s=await L.ls(page); for(const k in s) if(/estudio/i.test(k)) console.log(k,s[k].slice(0,500), 'len', s[k].length);
};
