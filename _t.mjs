import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage();
await p.setContent(`<style>@layer reset{[hidden]:not([hidden="until-found" i]){display:none !important}} div{display:flex;transition:opacity 1s, display 1s allow-discrete} div[hidden]{opacity:0} .x{display:flex !important}</style><div id=a>a</div><div id=b class=x hidden>b</div>`);
await p.waitForTimeout(100);
const r = await p.evaluate(async()=>{const a=document.getElementById('a');a.hidden=true;await new Promise(r=>setTimeout(r,200));const mid=getComputedStyle(a).display;await new Promise(r=>setTimeout(r,1100));return [mid,getComputedStyle(a).display,getComputedStyle(document.getElementById('b')).display]});
console.log(r); await b.close();
