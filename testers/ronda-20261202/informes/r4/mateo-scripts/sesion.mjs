export default async (page,L)=>{
 const [mat,tema,comp,min,notas]=JSON.parse(process.env.SES);
 await page.getByText('Estudio',{exact:true}).last().click(); await page.waitForTimeout(1500);
 await page.getByText('Nueva sesión',{exact:true}).last().click(); await page.waitForTimeout(1200);
 await L.clic(page,mat,{w:300});
 await L.escribe(page,'¿Qué estudiaste específicamente?',tema);
 await L.clic(page,comp,{w:300});
 if(['15','30','45','60','90'].includes(String(min))) await L.clic(page,min+'m',{w:300}); else { await L.setVal(page,'Minutos, otro valor',min); }
 if(notas) await L.escribe(page,'Notas, fórmulas o conceptos. Con apuntes, la IA puede analizar tu día.',notas);
 await L.clic(page,'Guardar sesión',{w:2000});
 const t=await L.texto(page); const i=t.indexOf('Estadísticas'); console.log(t.slice(i, i+120).replace(/\n/g,' '));
 const s=await L.ls(page); const k=Object.keys(s).find(k=>/sesiones_estudio/.test(k)); const a=JSON.parse(s[k]); console.log(a.length, JSON.stringify(a[a.length-1]).slice(0,200));
}
