/* Website ordering and the New Year offer (30% off cart subtotals of Rs 1,000 and above, free delivery) both close at this moment.
   After it, the pages go back to Ownly and Zomato by themselves. To open again, change the date and time. */
const CLOSES = new Date('2026-12-31T20:00:00+05:30');
const OFFER = {pct:.30, from:1000};
const isOpen = ()=> new Date() < CLOSES;
let shutDone = false;
function shutIfOver(){
  if(shutDone || isOpen()) return; shutDone = true;
  document.querySelectorAll('[data-open]').forEach(e=>e.remove());
  document.querySelectorAll('[data-closed]').forEach(e=>e.hidden=false);
  document.querySelectorAll('[data-closed-href]').forEach(e=>e.href=e.dataset.closedHref);
  document.dispatchEvent(new Event('zoco-closed'));
}
shutIfOver(); setInterval(shutIfOver, 5000);
document.addEventListener('visibilitychange', shutIfOver); addEventListener('pageshow', shutIfOver);
