export default async (page,L)=>{
 const t=await L.texto(page); console.log(t.slice(0,1500)); console.log(JSON.stringify(await L.botones(page,60)));
 const al=await page.evaluate(()=>[...document.querySelectorAll('[aria-label]')].map(e=>e.getAttribute('aria-label')).slice(0,40)); console.log(al);
}
