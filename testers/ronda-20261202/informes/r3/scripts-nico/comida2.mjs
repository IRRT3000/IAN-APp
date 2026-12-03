const pie=async(page,L)=>{const t=await L.texto(page); const i=t.lastIndexOf('Grasas (g)'); return t.slice(i,i+250).replace(/\n+/g,' ');};
export default async (page,L)=>{
  await L.clic(page,'Registrar',{w:1000}); await L.clic(page,/^ ?Comida/,{w:1200});
  await L.setVal(page,'Nombre del plato, obligatorio','     '); console.log('espacios:',await pie(page,L));
  await L.setVal(page,'Nombre del plato, obligatorio','🌮'.repeat(5)+' Tacos al pastor '+'muy '.repeat(120)); 
  console.log('largo valor len=',(await page.getByLabel('Nombre del plato, obligatorio').inputValue()).length);
  await L.setVal(page,'Calorías en kilocalorías','-350'); console.log('kcal -350 ->',await page.getByLabel('Calorías en kilocalorías').inputValue(), await pie(page,L));
  await L.setVal(page,'Calorías en kilocalorías','100'); await L.setVal(page,'Proteínas en gramos','500'); await L.setVal(page,'Carbohidratos en gramos','30'); await L.setVal(page,'Grasas en gramos','12,5');
  console.log('vals',await page.evaluate(()=>[...document.querySelectorAll('input')].slice(-4).map(i=>i.value)));
  console.log(await pie(page,L));
  await L.clic(page,'Cena');
  await page.getByText('Guardar',{exact:true}).last().dblclick(); await page.waitForTimeout(1500);
  const t=await L.texto(page); console.log(t.slice(-700));
  const s=await L.ls(page); for(const k in s) if(/comida|nutri/i.test(k)) console.log(k,s[k].slice(0,1200));
  await L.shot(page,'tmp');
};
