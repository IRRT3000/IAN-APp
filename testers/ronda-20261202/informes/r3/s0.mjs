import {abrir,texto,ls,SHOTS} from './lib-andres.mjs';
const {context,page,errs}=await abrir(new Date(2026,11,7,7,30));
console.log(await texto(page));
await page.screenshot({path:'/tmp/claude-0/a0.png'});
console.log(Object.keys(await ls(page)));
console.log(errs);
await context.close();
