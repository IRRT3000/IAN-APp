export default async (page,L)=>{
 const s=await L.ls(page); console.log(s['@fitness_tracker_consejo_diario_v1']);
 for(const k in s) if(/progres|sugeren|explic/i.test(k)) console.log(k, s[k].slice(0,800));
 const t=await L.texto(page); console.log(t.slice(t.indexOf('Resumen del día'), t.indexOf('Diciembre 2026')));
}
