export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Nueva sesión',{exact:true}).last().click(); await page.waitForTimeout(1200);
 await L.clic(page,'Física I',{w:300});
 await L.escribe(page,'¿Qué estudiaste específicamente?','Tiro parabólico y problemas de la guía 3');
 await L.clic(page,'No tanto',{w:300}); await L.clic(page,'45m',{w:300});
 await L.escribe(page,'Notas, fórmulas o conceptos. Con apuntes, la IA puede analizar tu día.','x = v0 cosθ t, y = v0 senθ t − g t²/2. Alcance máximo a 45°. No me sale el problema 7 (lanzamiento desde una altura).');
 await L.clic(page,'Guardar sesión',{w:2000});
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Materias'), t.indexOf('Materias')+700));
}
