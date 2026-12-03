export default async (page)=>{ console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>(b.getAttribute('aria-label')||'')+' | '+(b.innerText||'').replace(/\n/g,' ')+' | dis='+(b.getAttribute('aria-disabled')||b.disabled)).filter(s=>/onsejo|IA|Resumen/.test(s))));
 const l=page.getByRole('button',{name:/onsejo/}); console.log('n',await l.count()); await l.last().click({timeout:3000}).catch(e=>console.log('clickfail',e.message.split('\n').slice(0,6).join(' / ')));
 await page.waitForTimeout(2500); const t=await page.evaluate(()=>document.body.innerText); const i=t.indexOf('Resumen del día'); console.log(t.slice(i,i+600));
 await page.screenshot({path:'../Diego-r3-capturas/09-consejo-sin-ia.png'}); }
