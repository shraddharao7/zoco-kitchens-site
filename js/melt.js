/* Bends headings marked .bend into a gentle arc. Text stays real text for screen readers. */
(function(){
  const heads=[...document.querySelectorAll('.bend')];
  heads.forEach(h=>{
    h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g,' '));
    const walk=n=>[...n.childNodes].forEach(c=>{
      if(c.nodeType===1) return walk(c);
      if(c.nodeType!==3 || !c.textContent.trim()) return;
      const f=document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w=>{
        if(!w.trim()){ f.appendChild(document.createTextNode(w)); return; }
        const word=document.createElement('span'); word.className='bw'; word.setAttribute('aria-hidden','true');
        [...w].forEach(ch=>{ const s=document.createElement('span'); s.className='bl'; s.textContent=ch; word.appendChild(s); });
        f.appendChild(word);
      });
      c.replaceWith(f);
    });
    walk(h);
  });
  function bend(){
    heads.forEach(h=>{
      const ls=[...h.querySelectorAll('.bl')]; ls.forEach(l=>l.style.transform='');
      const lines=new Map();
      ls.forEach(l=>{ const r=l.getBoundingClientRect(), k=Math.round((r.top+window.scrollY)/20); (lines.get(k)||lines.set(k,[]).get(k)).push([l,r]); });
      lines.forEach(line=>{
        const a=line[0][1].left, b=line[line.length-1][1].right, mid=(a+b)/2, half=(b-a)/2||1;
        const lift=Math.min(22,half*.07);
        line.forEach(([l,r])=>{ const x=(r.left+r.width/2-mid)/half;
          l.style.transform=`translateY(${(lift*(x*x-.5)).toFixed(1)}px) rotate(${(Math.atan(2*lift*x/half)*180/Math.PI).toFixed(1)}deg)`; });
      });
    });
  }
  (document.fonts?document.fonts.ready:Promise.resolve()).then(bend);
  let t; addEventListener('resize',()=>{ clearTimeout(t); t=setTimeout(bend,120); });
})();
