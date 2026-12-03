export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 let t=await L.texto(page); let i=t.indexOf('Plan de repaso'); console.log('PLAN HOY:', t.slice(i, i+500));
 await page.getByText('Cronómetro',{exact:true}).last().click(); await page.waitForTimeout(1200);
 await L.clic(page,'Cálculo II',{w:300}); await L.clic(page,'Empezar',{w:1000});
 await page.clock.fastForward('40:00'); await page.waitForTimeout(800);
 await L.clic(page,'Terminar',{w:1500});
 await L.escribe(page,'¿Qué estudiaste específicamente?','Sustitución trigonométrica: casos con tan y sec');
 await L.clic(page,'Bien',{w:300});
 await L.escribe(page,'Notas, fórmulas o conceptos. Con apuntes, la IA puede analizar tu día.','√(a²+x²) → x = a tan θ; √(x²−a²) → x = a sec θ. Ya me salió ∫sec³x dx por partes.');
 await L.clic(page,'Guardar sesión',{w:2000});
 t=await L.texto(page); i=t.indexOf('Plan de repaso'); console.log('PLAN TRAS:', t.slice(i-400, i+500));
}
