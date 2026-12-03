export default async (page,L)=>{
 await page.getByLabel('Abrir configuración').click(); await page.waitForTimeout(1200);
 await page.getByText('Clave de Gemini').last().click(); await page.waitForTimeout(1000);
 const f=page.getByPlaceholder('Pega aquí tu clave de Google AI Studio'); await f.click(); await f.fill(process.env.GEMINI_KEY||'');
 await page.getByText(/Probar y guardar clave/).last().click(); await page.waitForTimeout(8000);
 const t=await L.texto(page); const i=t.lastIndexOf('Clave de Gemini'); console.log(t.slice(i-300, i+500));
}
