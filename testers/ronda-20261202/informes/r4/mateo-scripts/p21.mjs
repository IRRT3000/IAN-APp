export default async (page,L)=>{
 await page.waitForTimeout(5000);
 await page.screenshot({path:L.SHOTS+'/tmp-inicio-full.png', fullPage:true});
 console.log(JSON.stringify(await L.botones(page,60)));
}
