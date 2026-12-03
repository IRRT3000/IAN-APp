export default async (page,L)=>{
 const g=()=>page.evaluate(()=>{const t=document.body.innerText; const i=t.indexOf('Resumen del día'); return t.slice(i,i+260);});
 await page.getByLabel('Dormir media hora más').click(); await page.waitForTimeout(800); console.log(await g());
 await L.shot(page,'tmp-sueno');
}
