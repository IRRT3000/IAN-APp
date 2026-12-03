export default async (page,L)=>{
  await L.clic(page,'Entrenos',{w:1500});
  console.log(await page.evaluate(()=>{ const el=[...document.querySelectorAll('*')].filter(e=>e.childElementCount===0 && e.textContent==='Analizar mi sesión').pop(); let p=el; const out=[]; for(let i=0;i<6&&p;i++){ out.push(p.tagName+' role='+p.getAttribute('role')+' aria-disabled='+p.getAttribute('aria-disabled')+' label='+p.getAttribute('aria-label')); p=p.parentElement;} return out;}));
  await page.getByText('Analizar mi sesión',{exact:true}).last().click({force:true}); await page.waitForTimeout(2500);
  const t=await L.texto(page); console.log(t.slice(-500)); await L.shot(page,'tmp-b');
};
