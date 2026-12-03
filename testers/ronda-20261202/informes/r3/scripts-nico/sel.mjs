export default async (page,L)=>{
  await L.clic(page,'Terminar mis metas',{w:1200});
  for(let i=0;i<3;i++) await L.clic(page,'Continuar');
  console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-checked],[aria-selected],[aria-pressed]')].slice(-12).map(e=>(e.innerText||'').slice(0,25).replace(/\n/g,' ')+' checked='+e.getAttribute('aria-checked')+' sel='+e.getAttribute('aria-selected'))));
  await L.clic(page,/^Muy alta/); 
  console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-checked],[aria-selected]')].slice(-6).map(e=>(e.innerText||'').slice(0,25).replace(/\n/g,' ')+' checked='+e.getAttribute('aria-checked'))));
  await L.clic(page,'Continuar'); await L.clic(page,'Sí, lo sé'); for(let i=0;i<5;i++) await L.clic(page,'-5',{w:100}); await L.clic(page,'+5',{w:100});await L.clic(page,'+1',{w:100});await L.clic(page,'+1',{w:100});
  await L.clic(page,'Continuar'); const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Tu meta diaria'),t.lastIndexOf('Tu meta diaria')+400));
};
export const guardar=1;
