export default async (page)=>{ await page.getByLabel('Ánimo: 3 de 5, Normal').click(); await page.waitForTimeout(400);
 await page.getByLabel('Dormir media hora más').click(); await page.waitForTimeout(1500);
 console.log(await page.evaluate(()=>localStorage.getItem('@fitness_tracker_checkin_v1')));}
