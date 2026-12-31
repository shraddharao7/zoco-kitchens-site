/* The current website offer. To end it, set on:false (or give until a date, e.g. '2027-01-05', which is its last day). */
const OFFER = {on:true, until:null, pct:.30, over:1000};
const offerLive = ()=> OFFER.on && (!OFFER.until || new Date() < new Date(OFFER.until+'T23:59:59+05:30'));
if(!offerLive()) document.querySelectorAll('[data-offer]').forEach(e=>e.remove());
