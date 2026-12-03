export default async (page,L)=>{
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await L.clic(page,'Terminar',{w:1500});
 console.log(await page.evaluate(()=>[...document.querySelectorAll('[aria-checked="true"],[aria-selected="true"]')].map(e=>e.innerText||e.getAttribute('aria-label'))));
 await L.escribe(page,'¿Qué estudiaste específicamente?','Integrales por partes y sustitución trigonométrica');
 await L.clic(page,'Más o menos',{w:300});
 await L.escribe(page,'Notas, fórmulas o conceptos. Con apuntes, la IA puede analizar tu día.','∫u dv = uv − ∫v du. LIATE para elegir u. Me trabé con ∫sec^3 x dx y con sustitución x = a·sen θ; no sé cuándo usar tan θ.');
 await L.clic(page,'Guardar sesión',{w:2000});
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Materias'), t.indexOf('Materias')+900));
 const s=await L.ls(page); for(const k in s) if(/sesion|estudio/i.test(k)) console.log(k,s[k].slice(0,600));
 await page.screenshot({path:L.SHOTS+'/tmp-tras-guardar.png'});
}
