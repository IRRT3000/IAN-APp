export default async (page,L)=>{
 await page.waitForTimeout(2500);
 await page.getByText('Registrar comida').last().click(); await page.waitForTimeout(1500);
 const t=await L.texto(page); console.log(t.slice(-1500)); console.log(JSON.stringify(await L.botones(page,25)));
}
