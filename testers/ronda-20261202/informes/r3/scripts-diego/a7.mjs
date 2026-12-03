const T=async p=>p.evaluate(()=>document.body.innerText);
export default async (page)=>{ await page.getByText('Entrenos',{exact:true}).last().click(); await page.waitForTimeout(900);
 await page.getByText('Empezar ejercicio').last().click(); await page.waitForTimeout(900);
 await page.getByText('Press de banca plano con barra',{exact:true}).last().click(); await page.waitForTimeout(1200);
 let t=await T(page); let i=t.lastIndexOf('Press de banca plano con barra'); console.log(t.slice(i-200,i+1500));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,[role=button],button')].map(b=>(b.getAttribute('aria-label')||b.innerText||'').replace(/\n/g,' ')).filter(Boolean).slice(-30)));
 await page.screenshot({path:'tmp1.png'});
}
