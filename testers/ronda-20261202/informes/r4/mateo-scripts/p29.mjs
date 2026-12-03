export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await L.clic(page,'Terminar',{w:1500});
 const t=await L.texto(page); console.log(t.slice(t.lastIndexOf('Estudio\n')+8)); console.log(JSON.stringify(await L.botones(page,25)));
 console.log(await page.evaluate(()=>[...document.querySelectorAll('input,textarea')].map(e=>e.placeholder+'|'+e.getAttribute('aria-label')+'|'+e.value)));
 await page.screenshot({path:L.SHOTS+'/tmp-terminar.png'});
}
