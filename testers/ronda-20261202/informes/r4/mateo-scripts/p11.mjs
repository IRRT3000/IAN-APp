export default async (page,L)=>{
 await L.clic(page,'Terminar mis metas',{w:1200});
 await L.clic(page,'Continuar',{w:1000});
 await page.getByText(/^Ligera/).last().click(); await page.waitForTimeout(300);
 await L.clic(page,'Continuar',{w:1000});
 await L.clic(page,'2',{w:300}); await L.clic(page,'Continuar',{w:1000});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,25)));
}
