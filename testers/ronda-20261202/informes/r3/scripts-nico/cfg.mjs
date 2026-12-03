export default async (page,L)=>{
  console.log(await page.evaluate(()=>[...document.querySelectorAll('[role=button],button')].map(b=>b.getAttribute('aria-label')).filter(Boolean).slice(0,14)));
};
