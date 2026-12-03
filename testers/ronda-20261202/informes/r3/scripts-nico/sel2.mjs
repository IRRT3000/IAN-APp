import f from './sel.mjs';
export default async (page,L)=>{ await f(page,L);
  console.log(await page.evaluate(()=>[...document.querySelectorAll('input,[role=button]')].slice(-10).map(e=>(e.getAttribute('aria-label')||e.innerText||'').slice(0,40))));
  await page.getByText('Guardar metas',{exact:true}).last().dblclick(); await page.waitForTimeout(1500);
  const t=await L.texto(page); console.log(t.slice(0,600));
  const s=await L.ls(page); for(const k in s) if(/perfil|meta|pref/.test(k)) console.log(k,s[k].slice(0,900));
};
