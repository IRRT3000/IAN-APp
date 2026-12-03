export default async (page,L)=>{
 const s=await L.ls(page); console.log(s['@fitness_tracker_checkin_v1']);
 const t=await L.texto(page); console.log(t.slice(0,400));
}
