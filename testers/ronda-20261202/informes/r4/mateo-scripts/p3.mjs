export default async (page,L)=>{
 await L.clic(page,/Seguir donde lo dejé|Empezar/,{w:1200});
 console.log((await L.modal(page)).slice(0,300));
 await page.getByText('Hombre',{exact:true}).last().click(); await page.waitForTimeout(400); await L.clic(page,'Continuar',{w:1000});
 console.log(await L.modal(page)); console.log(JSON.stringify(await L.botones(page,20)));
}
