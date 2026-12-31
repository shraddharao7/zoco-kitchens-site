/* ---- Cart and WhatsApp ordering for menu.html. Payment QR goes out on WhatsApp; nothing is paid here. ---- */
const PHONE='917207913443', GST=.05, CART_KEY='zoco-cart', WHO_KEY='zoco-who';
const rs = n=>'₹'+n.toLocaleString('en-IN'), safe = s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const keep=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(_){} }, recall=k=>{ try{ return JSON.parse(localStorage.getItem(k)); }catch(_){ return null; } };
let cart=[], sent=false;

const itemPrice=(item,s)=> item.sizes ? item.sizes[s].price : item.price;
const chosen=x=>(x.item.groups||[]).flatMap(g=>g.options.filter(o=>(x.sel[g.key]||[]).includes(o.n)).map(o=>({g,o})));
const unit=x=>itemPrice(x.item,x.size)+chosen(x).reduce((a,c)=>a+c.o.p,0);
const cartName=x=>x.item.name+(x.size?`, ${x.size}`:(x.item.vtag?`, ${x.item.vtag}`:''));
const cartKey=x=>x.item.category+cartName(x)+JSON.stringify(x.sel);

function bill(){
  const sub=cart.reduce((a,x)=>a+unit(x)*x.q,0), off=isOpen()&&sub>=OFFER.from?Math.round(sub*OFFER.pct):0, net=sub-off, gst=Math.round(net*GST);
  return {sub,off,net,gst,total:net+gst};
}
function addToCart(item,size,sel){
  const x={item,size,sel,q:1}, same=cart.find(c=>cartKey(c)===cartKey(x));
  if(same) same.q=Math.min(50,same.q+1); else cart.push(x);
  sent=false; saveCart();
}
function saveCart(){ keep(CART_KEY,cart.map(x=>({c:x.item.category,n:x.item.name,s:x.size,sel:x.sel,q:x.q}))); drawCart(); }
function loadCart(){
  (recall(CART_KEY)||[]).forEach(d=>{ // rebuilt from today's menu, so prices are never stale
    const item=MENU.flatMap(c=>c.items).find(i=>i.category===d.c&&i.name===d.n);
    if(!item||(item.sizes?!item.sizes[d.s]:d.s)) return;
    const sel={}; (item.groups||[]).forEach(g=>{ const ok=((d.sel||{})[g.key]||[]).filter(n=>g.options.some(o=>o.n===n)); if(ok.length) sel[g.key]=ok; else if(g.required) sel[g.key]=[...g.defaults]; });
    cart.push({item,size:d.s,sel,q:Math.max(1,Math.min(50,d.q|0))});
  });
}
/* a copy of each order goes to the kitchen screen (kitchen.html); kept here and retried if the connection drops */
const API='https://script.google.com/macros/s/AKfycbyaJkNbLqfjWGMXT8_8Lq5RAtq1GGPdZLNTJeqT2ahMlVBbkWb0NffYGZkEzN8ZVlkA/exec', Q_KEY='zoco-order-queue';
let code='', codeFor='';
function number(){ const k=JSON.stringify([cart.map(x=>[cartKey(x),x.q]),slotNow(),...['cName','cPhone','cAddr','cNote'].map(i=>$(i).value)]); if(k!==codeFor){ codeFor=k; code='ZK-'+Date.now().toString(36).slice(-6).toUpperCase(); } }
function sendKitchen(o){ fetch(API,{method:'POST',keepalive:true,body:JSON.stringify(o)}).then(x=>x.json()).then(d=>{ if(d.ok||!/Busy|wrong/.test(d.error)) keep(Q_KEY,(recall(Q_KEY)||[]).filter(x=>x.id!==o.id)); }).catch(()=>{}); }
function toKitchen(){ const b=bill(), v=i=>$(i).value.trim(), o={do:'place',id:code,t:Date.now(),name:v('cName'),phone:v('cPhone'),address:v('cAddr'),note:v('cNote'),when:'Today, '+slotNow(),items:cart.map(x=>({n:cartName(x),q:x.q,d:chosen(x).map(c=>c.o.n)})),sub:b.sub,off:b.off,gst:b.gst,total:b.total}; keep(Q_KEY,[...(recall(Q_KEY)||[]).filter(x=>x.id!==o.id),o].slice(-5));
  try{ navigator.sendBeacon(API,JSON.stringify(o)); }catch(_){} // survives the phone jumping to WhatsApp; the sheet keeps one copy per order number
  sendKitchen(o); }
const retry=()=>(recall(Q_KEY)||[]).filter(o=>Date.now()-o.t<36e5*3).forEach(sendKitchen);
const nudge=b=>!isOpen()||!b.sub?'':b.off?`New Year offer applied. You save ${rs(b.off)}.`:`Add ${rs(OFFER.from-b.sub)} more to get ${Math.round(OFFER.pct*100)}% off.`;

function drawCart(){
  const n=cart.reduce((a,x)=>a+x.q,0), b=bill();
  $('cartBar').hidden=!n||!isOpen(); document.body.classList.toggle('has-cart',!!n&&isOpen());
  $('cartBarText').innerHTML=`<b>${n} ${n===1?'item':'items'}, ${rs(b.net)}</b><small>${nudge(b)||'GST extra, free delivery'}</small>`;
  const list=$('cartList'); list.innerHTML=''; $('cartForm').hidden=!n;
  if(!n){ list.innerHTML='<p class="cart-empty">Nothing here yet. Pick something good.</p>'; $('cartBill').innerHTML=''; return; }
  cart.forEach((x,i)=>{
    const row=el('div','cart-row',`<div><b>${x.item.name}</b><small>${[x.size||x.item.vtag,...chosen(x).map(c=>c.o.n)].filter(Boolean).join(', ')}</small></div><strong>${rs(unit(x)*x.q)}</strong>`);
    const s=el('div','cart-q'), mk=(t,l,d)=>{ const e=el('button',null,t); e.type='button'; e.setAttribute('aria-label',`${l} ${x.item.name}`); e.onclick=()=>{ x.q+=d; if(x.q<1) cart.splice(i,1); if(x.q>50) x.q=50; sent=false; saveCart(); }; return e; };
    s.append(mk('−','One less',-1),el('span',null,x.q),mk('+','One more',1)); row.append(s); list.append(row);
  });
  const m=cart.reduce((a,x)=>{ const y=macrosOf(x.item,x.size,x.sel); return sumM(a,{k:y.k*x.q,p:y.p*x.q,c:y.c*x.q,f:y.f*x.q,fi:y.fi*x.q}); },ZERO_M);
  $('cartBill').innerHTML=`<p class="cart-mac">${g1(m.p)} protein, ${g1(m.fi)} fibre, ${whole(m.k)} kcal in all, approximately</p>
    <p><span>Subtotal</span><b>${rs(b.sub)}</b></p>${b.off?`<p class="off"><span>New Year offer, ${Math.round(OFFER.pct*100)}% off</span><b>−${rs(b.off)}</b></p>`:''}
    <p><span>GST, 5%</span><b>${rs(b.gst)}</b></p><p><span>Delivery</span><b>Free</b></p><p class="sum"><span>Total</span><b>${rs(b.total)}</b></p>
    ${!b.off&&nudge(b)?`<p class="cart-nudge">${nudge(b)}</p>`:''}`;
  if(!sent) $('cartAfter').innerHTML='';
}
function orderText(){
  const b=bill(), v=id=>$(id).value.trim();
  return ['Hi Zoco! I\'d like to order:',`Order ${code}`,'',...cart.flatMap((x,i)=>[`*${i+1}. ${cartName(x)}* x${x.q}`,...chosen(x).map(c=>`   - ${c.o.n}`),`   ${rs(unit(x)*x.q)}`]),'',
    `Subtotal: ${rs(b.sub)}`,b.off&&`New Year offer, ${Math.round(OFFER.pct*100)}% off: -${rs(b.off)}`,`GST, 5%: ${rs(b.gst)}`,`Delivery: Free`,`*Total: ${rs(b.total)}*`,'',
    `Name: ${v('cName')}`,`Phone: ${v('cPhone')}`,`Address: ${v('cAddr')}`,`Delivery time: Today, ${slotNow()}`,v('cNote')&&`Note: ${v('cNote')}`,'','Please send me the payment QR code. I understand my order is confirmed only after my payment is confirmed.'].filter(x=>x!==0&&x!==false&&x!=null).join('\n').replace(/\n{3,}/g,'\n\n');
}
/* one-hour delivery slots for today, Hyderabad time. A slot closes when it starts. */
const slotNow=()=>{ const r=document.querySelector('#cSlots input:checked'); return r?r.value:''; };
function drawSlots(){
  const h=new Date(Date.now()+198e5).getUTCHours(), was=slotNow();
  $('cSlots').innerHTML=Array.from({length:9},(_,i)=>12+i).map(s=>{ const t=`${s%12||12}-${s-11} pm`, off=h>=s; return `<label><input type="radio" name="cSlot" value="${t}" required ${off?'disabled':''} ${!off&&t===was?'checked':''}><span>${t}</span></label>`; }).join('');
}
setInterval(()=>{ if($('cartBox').open) drawSlots(); },30000);
document.addEventListener('zoco-closed',()=>{ drawCart(); renderTotal();
  if($('cartBox').open){ $('cartForm').hidden=true; $('cartBill').innerHTML=''; $('cartList').innerHTML='<p class="cart-empty"><b>Website ordering has closed for today.</b><br>You can still order on <a href="https://ownly.food/app/brand/BR510232" target="_blank" rel="noopener">Ownly</a> or <a href="https://zomato.onelink.me/xqzv/0hrv7rhu" target="_blank" rel="noopener">Zomato</a>.</p>'; } });
$('cPhone').oninput=()=>$('cPhone').setCustomValidity('');
$('cartForm').onsubmit=e=>{
  e.preventDefault(); shutIfOver(); if(!isOpen()) return;
  drawSlots(); if(!slotNow()){ $('cartForm').reportValidity(); return; }
  const d=$('cPhone').value.replace(/\D/g,'').slice(-10);
  if(!/^[6-9]\d{9}$/.test(d)){ $('cPhone').setCustomValidity('Enter a 10-digit mobile number.'); $('cPhone').reportValidity(); return; }
  keep(WHO_KEY,{n:$('cName').value.trim(),p:$('cPhone').value.trim(),a:$('cAddr').value.trim()});
  number(); toKitchen();
  const u=`https://wa.me/${PHONE}?text=${encodeURIComponent(orderText())}`; sent=true;
  $('cartAfter').innerHTML=`<p><b>Now hit send in WhatsApp.</b> We'll reply with a QR code to pay. Your order is confirmed only after we confirm the payment.</p><p><a href="${safe(u)}" target="_blank" rel="noopener">WhatsApp didn't open? Tap here.</a></p>`;
  const c=el('button','cart-clear','Sent it. Clear my cart'); c.type='button'; c.onclick=()=>{ cart=[]; sent=false; $('cNote').value=''; saveCart(); $('cartBox').close(); }; $('cartAfter').append(c);
  window.open(u,'_blank','noopener'); $('cartAfter').scrollIntoView({behavior:'smooth',block:'nearest'});
};
$('cartBar').onclick=()=>{ drawCart(); drawSlots(); $('cartBox').showModal(); };
$('cartClose').onclick=()=>$('cartBox').close();
$('cartBox').onclick=e=>{ if(e.target===$('cartBox')) $('cartBox').close(); };
{ const w=recall(WHO_KEY); if(w){ $('cName').value=w.n||''; $('cPhone').value=w.p||''; $('cAddr').value=w.a||''; } }
retry(); setInterval(retry,20000); addEventListener('online',retry); addEventListener('pageshow',e=>{ if(e.persisted) retry(); });
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) retry(); });
loadCart(); drawCart(); drawSlots();
