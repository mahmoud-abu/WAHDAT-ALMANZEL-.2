(function(){
"use strict";
const $  = (s,r)=> (r||document).querySelector(s);
const $$ = (s,r)=> Array.from((r||document).querySelectorAll(s));
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NF = new Intl.NumberFormat('en-US');

/* ملاحظة متانة: الأشرطة والعدّادات تحمل قيمها الحقيقية في HTML، فتظهر صحيحة بلا جافاسكربت.
   التصفير يحدث لحظة الظهور فقط — أي بينما العنصر ما يزال شفافًا — فلا يراه أحد. */

/* ══ 1. الفسيفساء: 947 خلية، كل خلية منتج ══ */
const GROUPS = [
  {k:'winner',   n:177, label:'رابح — مخزون ومبيعات'},
  {k:'out',      n:232, label:'نافد — لا مخزون'},
  {k:'dead',     n:191, label:'ميت — مخزون بلا مبيعات'},
  {k:'disabled', n:347, label:'معطّل — يحمل وسم مشكلة'}
];
/* الإجماليات مؤكدة: 214 باع / 733 صامت. توزيع الـ37 خارج الرابحين تقديري للعرض — مسجّل في القسم 09. */
const SOLD_TOTAL = 214, EXTRA_SELLERS = SOLD_TOTAL - 177;

const mosaic = $('#mosaic');
if (mosaic){
  const frag = document.createDocumentFragment();
  let idx = 0, extra = EXTRA_SELLERS;
  GROUPS.forEach(g=>{
    for (let j=0;j<g.n;j++){
      const c = document.createElement('i');
      c.className = 'cell';
      c.dataset.c = g.k;
      let sold = 0;
      if (g.k === 'winner') sold = 1;
      else if (g.k === 'out' && extra > 0){ sold = 1; extra--; }
      c.dataset.s = sold;
      c.style.setProperty('--i', idx++);
      frag.appendChild(c);
    }
  });
  mosaic.appendChild(frag);
}

/* ══ 2. تلميح مشترك ══ */
const tip = $('#tip');
function placeTip(x, y){
  const r = tip.getBoundingClientRect();
  let left = Math.max(10, Math.min(x - r.width/2, window.innerWidth - r.width - 10));
  let top = y - r.height - 14;
  if (top < 8) top = y + 18;
  tip.style.left = left+'px'; tip.style.top = top+'px';
}
function showTip(html, x, y){
  if (tip.innerHTML !== html) tip.innerHTML = html;   /* لا نُعيد بناء DOM إلا عند تغيّر النص */
  tip.classList.add('on');
  placeTip(x, y);
}
function hideTip(){ tip.classList.remove('on'); }

const LAB = {}; GROUPS.forEach(g=> LAB[g.k]=g.label);
if (mosaic){
  mosaic.addEventListener('pointerover', e=>{
    const cell = e.target.closest('.cell'); if(!cell) return;
    const txt = mosaic.dataset.lens === 'sales'
      ? (cell.dataset.s === '1' ? '<b>باع خلال 30 يومًا</b>' : '<b>صامت</b> — صفر وحدة')
      : '<b>'+LAB[cell.dataset.c]+'</b>';
    showTip(txt + ' · منتج واحد', e.clientX, e.clientY);
  });
  mosaic.addEventListener('pointerout', hideTip);
  mosaic.addEventListener('pointermove', e=>{
    if (tip.classList.contains('on')) placeTip(e.clientX, e.clientY);
  });
}

/* ══ 3. العدسة + المفتاح ══ */
const LEGEND = {
  class: [
    {k:'winner',  sw:'sw-winner',  name:'رابح',  v:177, p:'18.7%'},
    {k:'out',     sw:'sw-out',     name:'نافد',  v:232, p:'24.5%'},
    {k:'dead',    sw:'sw-dead',    name:'ميت',   v:191, p:'20.2%'},
    {k:'disabled',sw:'sw-disabled',name:'معطّل', v:347, p:'36.6%'}
  ],
  sales: [
    {k:'sold',   sw:'sw-winner', name:'باع خلال 30 يومًا', v:214, p:'22.6%'},
    {k:'silent', sw:'sw-dead',   name:'صامت — صفر وحدة',   v:733, p:'77.4%'}
  ]
};
const legend = $('#legend'), note = $('#mosaicNote');
const NOTES = {
  class:'المربّع المفرّغ = نافد · المربّع المخطّط = معطّل · المربّع الباهت = بلا مبيعات',
  sales:'الإجماليات مؤكدة. توزيع الـ37 بائعًا خارج الرابحين على الخلايا تقديري للعرض — مسجّل في الفجوات.'
};
function renderLegend(lens){
  legend.innerHTML = LEGEND[lens].map(l=>
    '<button type="button" class="leg" data-k="'+l.k+'" aria-pressed="false">'+
      '<span class="leg-top"><i class="swatch '+l.sw+'"></i><span class="leg-name">'+l.name+'</span></span>'+
      '<b class="leg-val num">'+NF.format(l.v)+'<span class="leg-pct">'+l.p+'</span></b>'+
    '</button>').join('');
  legend.style.gridTemplateColumns = lens==='sales' ? 'repeat(2,1fr)' : '';
  note.innerHTML = '<svg class="ic ic-sm" aria-hidden="true"><use href="#i-info"/></svg>' + NOTES[lens];
}
function setLens(lens){
  mosaic.dataset.lens = lens;
  delete mosaic.dataset.focus;
  $('#lensClass').setAttribute('aria-pressed', String(lens==='class'));
  $('#lensSales').setAttribute('aria-pressed', String(lens==='sales'));
  mosaic.setAttribute('aria-label', lens==='sales'
    ? 'فسيفساء 947 منتجًا حسب المبيعات: 214 باعت وحدة واحدة على الأقل، و733 صامتة.'
    : 'فسيفساء 947 منتجًا حسب التصنيف: 177 رابحًا، 232 نافدًا، 191 ميتًا، 347 معطّلًا.');
  renderLegend(lens);
}
$('#lensClass').addEventListener('click', ()=> setLens('class'));
$('#lensSales').addEventListener('click', ()=> setLens('sales'));

legend.addEventListener('click', e=>{
  const b = e.target.closest('.leg'); if(!b) return;
  const on = b.getAttribute('aria-pressed') === 'true';
  $$('.leg', legend).forEach(x=> x.setAttribute('aria-pressed','false'));
  if (on){ delete mosaic.dataset.focus; }
  else { b.setAttribute('aria-pressed','true'); mosaic.dataset.focus = b.dataset.k; }
});
renderLegend('class');

/* ══ 4. مخطط شرائح السعر ══ */
const BANDS = [
  {l:'600+',    c:11,  r:0,  u:0},
  {l:'300–600', c:179, r:16, u:153},
  {l:'150–300', c:230, r:23, u:442},
  {l:'80–150',  c:291, r:25, u:465},
  {l:'50–80',   c:142, r:19, u:116},
  {l:'0–50',    c:94,  r:34, u:197}
];
function buildPriceChart(){
  const W=760,H=360, x0=62, x1=706, yTop=30, yBot=300, cMax=300, rMax=40;
  const step=(x1-x0)/BANDS.length, bw=54, plotH=yBot-yTop;
  const yC = v => yBot - (v/cMax)*plotH;
  const yR = p => yBot - (p/rMax)*plotH;
  let s = '<svg class="chart" viewBox="0 0 '+W+' '+H+'" style="direction:ltr" role="presentation">';
  [0,75,150,225,300].forEach(g=>{
    s += '<line class="grid" x1="'+x0+'" y1="'+yC(g)+'" x2="'+x1+'" y2="'+yC(g)+'"/>';
    s += '<text class="tick" x="'+(x1+8)+'" y="'+(yC(g)+4)+'" text-anchor="start">'+g+'</text>';
  });
  [0,10,20,30,40].forEach(p=>{
    s += '<text class="tick" x="'+(x0-10)+'" y="'+(yR(p)+4)+'" text-anchor="end">'+p+'%</text>';
  });
  BANDS.forEach((b,i)=>{
    const cx = x0 + step*(i+0.5), h = yBot - yC(b.c);
    s += '<rect class="bar'+(b.r>=30?' hi':'')+'" x="'+(cx-bw/2)+'" y="'+yC(b.c)+'" width="'+bw+'" height="'+Math.max(h,1)+'" rx="3"'+
         ' style="transform:scaleY(0);transform-origin:center bottom;transform-box:fill-box;transition:transform .85s cubic-bezier(.2,.8,.2,1) '+(i*70)+'ms"'+
         ' data-i="'+i+'"/>';
    s += '<text class="val" x="'+cx+'" y="'+(yC(b.c)-9)+'" text-anchor="middle">'+b.c+'</text>';
    s += '<text class="lab" x="'+cx+'" y="'+(yBot+22)+'" text-anchor="middle">'+b.l+'</text>';
  });
  const refY = yR(22.6);
  s += '<line class="refline" x1="'+x0+'" y1="'+refY+'" x2="'+x1+'" y2="'+refY+'"/>';
  s += '<text class="reflab" x="'+(x0+4)+'" y="'+(refY-6)+'" text-anchor="start">avg 22.6%</text>';
  const pts = BANDS.map((b,i)=> (x0+step*(i+0.5))+','+yR(b.r));
  s += '<polyline class="rate-line" id="rateLine" points="'+pts.join(' ')+'"/>';
  BANDS.forEach((b,i)=>{
    const cx = x0+step*(i+0.5);
    s += '<circle class="rate-dot'+(b.r>=30?' hi':'')+'" cx="'+cx+'" cy="'+yR(b.r)+'" r="5"/>';
    s += '<text class="val" x="'+cx+'" y="'+(yR(b.r)-13)+'" text-anchor="middle" style="fill:var(--ink)">'+b.r+'%</text>';
  });
  s += '<line class="axis" x1="'+x0+'" y1="'+yBot+'" x2="'+x1+'" y2="'+yBot+'"/>';
  s += '</svg>';
  const host = $('#priceChart'); host.innerHTML = s;

  host.addEventListener('pointerover', e=>{
    const r = e.target.closest('.bar'); if(!r) return;
    const b = BANDS[+r.dataset.i];
    showTip('<b>'+b.l+' ريال</b> · '+b.c+' منتجًا · يبيع منها '+b.r+'% · '+b.u+' وحدة', e.clientX, e.clientY);
  });
  host.addEventListener('pointerout', hideTip);

  const line = $('#rateLine');
  if (line && !REDUCED){
    const len = line.getTotalLength();
    line.style.strokeDasharray = len; line.style.strokeDashoffset = len;
    line.style.transition = 'stroke-dashoffset 1.1s ease .45s';
  }
  return host;
}
const priceHost = buildPriceChart();

/* ══ 5. تركّز الإيراد ══ */
function buildConc(){
  const W=760,H=318, x0=40, BW=680, tY=58, tH=38, bY=222, bH=38, mid=(tY+tH+bY)/2;
  const cat=[{w:77.4,cls:'low'},{w:17.1,cls:'mid'},{w:5.5,cls:'top'}];
  const rev=[{w:0,cls:'low'},{w:20,cls:'mid'},{w:80,cls:'top'}];
  const px = p => (p/100)*BW;
  let tx=x0, bx=x0, T={}, B={};
  cat.forEach(c=>{ T[c.cls]=[tx, tx+px(c.w)]; tx += px(c.w); });
  rev.forEach(c=>{ B[c.cls]=[bx, bx+px(c.w)]; bx += px(c.w); });
  const cen = a => (a[0]+a[1])/2;

  let s = '<svg class="chart" viewBox="0 0 '+W+' '+H+'" style="direction:ltr" role="presentation">';
  ['low','mid','top'].forEach(k=>{
    const [a,b]=T[k], [c,d]=B[k];
    if (b-a < .5) return;
    s += '<path class="ribbon rb-'+k+'" d="M'+a+','+(tY+tH)+' L'+b+','+(tY+tH)+
         ' C'+b+','+mid+' '+d+','+mid+' '+d+','+bY+
         ' L'+c+','+bY+' C'+c+','+mid+' '+a+','+mid+' '+a+','+(tY+tH)+' Z"/>';
  });
  ['low','mid','top'].forEach(k=>{
    const [a,b]=T[k];
    s += '<rect class="sg-'+k+'" x="'+a+'" y="'+tY+'" width="'+(b-a)+'" height="'+tH+'" rx="2"/>';
  });
  ['mid','top'].forEach(k=>{
    const [a,b]=B[k];
    s += '<rect class="sg-'+k+'" x="'+a+'" y="'+bY+'" width="'+(b-a)+'" height="'+bH+'" rx="2"/>';
  });
  s += '<line x1="'+x0+'" y1="'+bY+'" x2="'+x0+'" y2="'+(bY+bH)+'" stroke="var(--mute)" stroke-width="3" stroke-dasharray="3 3"/>';

  /* عناوين الصفوف على اليمين — بداية القراءة في RTL */
  s += '<text class="barlab" x="720" y="20" text-anchor="end" style="direction:rtl">الكتالوج · 947 منتجًا</text>';
  s += '<text class="barlab" x="720" y="'+(H-6)+'" text-anchor="end" style="direction:rtl">الإيراد · 201,991 ريالًا</text>';

  /* أرقام داخل الأشرطة — كلها بلون الحبر لتباين ≥ 5:1 */
  s += '<text class="segnum dark" x="'+cen(T.low)+'" y="'+(tY+24)+'" text-anchor="middle">733 · 77.4%</text>';
  s += '<text class="segnum dark" x="'+cen(T.mid)+'" y="'+(tY+24)+'" text-anchor="middle" style="font-size:11px">162 · 17.1%</text>';
  s += '<text class="segcap" x="'+cen(T.top)+'" y="47" text-anchor="middle" style="fill:var(--sage-800);font-weight:600;font-family:var(--f-mono)">52 · 5.5%</text>';
  s += '<line x1="'+cen(T.top)+'" y1="51" x2="'+cen(T.top)+'" y2="'+tY+'" stroke="var(--sage-700)" stroke-width="1"/>';

  s += '<text class="segnum dark" x="'+cen(B.top)+'" y="'+(bY+24)+'" text-anchor="middle" style="direction:rtl;font-size:13px">80% من الإيراد</text>';
  s += '<text class="segnum dark" x="'+cen(B.mid)+'" y="'+(bY+24)+'" text-anchor="middle">20%</text>';
  s += '<text class="segcap" x="'+(x0+6)+'" y="'+(bY-9)+'" text-anchor="start" style="fill:var(--slate);font-family:var(--f-mono)">0%</text>';
  s += '</svg>';
  $('#concChart').innerHTML = s;
}
buildConc();

/* ══ 6. مستكشف الكتالوج ══ */
const ROWS = [
  {sku:'40-A31083A', t:'Wooden Room Divider 4 Panels',  p:249,   s:'>0', f:'express',     u:42, g:10483.65, o:'winning',     c:'winner'},
  {sku:'60-ALF022',  t:'4pc Acrylic Nesting Side Table',p:420,   s:'>0', f:'express',     u:25, g:10419.15, o:'winning',     c:'winner'},
  {sku:'40-MZ2B',    t:'Adjustable Metal Garment Rack', p:188,   s:'>0', f:'express',     u:50, g:9761.84,  o:'winning',     c:'winner'},
  {sku:'51-A35508',  t:'Rattan Partition 4 Panels',     p:229,   s:'>0', f:'express',     u:43, g:9355.02,  o:'winning',     c:'winner'},
  {sku:'51-A3804',   t:'Wooden Divider Rattan 4 Panels',p:229,   s:'>0', f:'express',     u:41, g:8647.58,  o:'winning',     c:'winner'},
  {sku:'40-TP01',    t:'Set of 3 Brown Nesting Tables', p:227.7, s:'>0', f:'express',     u:37, g:8394.54,  o:'winning',     c:'winner'},
  {sku:'40-DS2123',  t:'Dining Table Set + 4 Chairs',   p:386,   s:'>0', f:'express',     u:21, g:8109.45,  o:'winning',     c:'winner'},
  {sku:'40-DS2122',  t:'Wooden Dining Set + 4 Chairs',  p:386,   s:'>0', f:'express',     u:19, g:7386.00,  o:'winning',     c:'winner'},
  {sku:'40-KE27716', t:'4pc Folding Serving Table',     p:545,   s:'0',  f:'—',           u:2,  g:1090,     o:'stock_check', c:'out'},
  {sku:'60-MRD102',  t:'Plastic Waste Basket with Lid', p:36,    s:'20', f:'fbp',         u:21, g:313,      o:'live',        c:'winner', warn:'سعر الشاشة 14.90'},
  {sku:'25-KE26915', t:'Oval Ceramic Vase 19cm Black',  p:39,    s:'29', f:'express',     u:0,  g:0,        o:'psku_active', c:'dead'},
  {sku:'60-SA319',   t:'Acrylic Serving Trays Set',     p:49,    s:'5',  f:'marketplace', u:0,  g:0,        o:'live',        c:'dead'},
  {sku:'25-C3AM223', t:'Ceramic Incense Burner 12cm',   p:23,    s:'3',  f:'—',           u:0,  g:0,        o:'psku_active', c:'disabled'},
  {sku:'40-CH600611W',t:'40cm White Wall Shelf',        p:null,  s:'6',  f:'—',           u:0,  g:0,        o:'no_offer',    c:'disabled'},
  {sku:'95-WT434A',  t:'مبخرة فولاذ',                   p:74,    s:'>0', f:'—',           u:0,  g:0,        o:'—',           c:'dead', del:1},
  {sku:'85-00134S',  t:'صينية تقديم',                   p:76,    s:'>0', f:'—',           u:0,  g:0,        o:'—',           c:'dead', del:1},
  {sku:'1-00224P',   t:'رف بلاستيك',                    p:45,    s:'>0', f:'—',           u:0,  g:0,        o:'—',           c:'dead', del:1},
  {sku:'60-2FAM256', t:'فرشاة حمّام',                   p:40,    s:'>0', f:'—',           u:0,  g:0,        o:'—',           c:'dead', del:1},
  {sku:'1013',       t:'لفة فقاعات تغليف',              p:40,    s:'>0', f:'—',           u:0,  g:0,        o:'—',           c:'dead', del:1}
];
const CH = {winner:['chip-winner','رابح'], dead:['chip-dead','ميت'], disabled:['chip-disabled','معطّل'], out:['chip-out','نافد']};
let state = {q:'', f:'all', s:'gmv', dir:-1};
const tbody=$('#tbody'), emptyEl=$('#empty'), countEl=$('#count');

function money(v){ return v ? NF.format(Math.round(v*100)/100) : '0'; }
/* تطبيع عربي: الألف بأشكالها، التاء المربوطة، الياء — حتى لا يفشل البحث على فرق حرف */
function norm(s){
  return s.toLowerCase()
          .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627')
          .replace(/\u0629/g,'\u0647')
          .replace(/\u0649/g,'\u064A')
          .replace(/[\u064B-\u0652\u0640]/g,'');
}
function render(){
  let rows = ROWS.filter(r=>{
    if (state.f !== 'all' && r.c !== state.f) return false;
    if (!state.q) return true;
    const q = norm(state.q);
    return norm(r.sku).includes(q) || norm(r.t).includes(q);
  });
  const key = state.s;
  rows.sort((a,b)=>{
    const av = key==='price' ? (a.p==null?-1:a.p) : a[key==='gmv'?'g':'u'];
    const bv = key==='price' ? (b.p==null?-1:b.p) : b[key==='gmv'?'g':'u'];
    return (av-bv)*state.dir;
  });
  tbody.innerHTML = rows.map(r=>{
    const [cls,lab] = CH[r.c];
    return '<tr>'+
      '<td class="mono" style="font-size:.8rem;white-space:nowrap">'+r.sku+'</td>'+
      '<td style="min-width:190px">'+r.t+
        (r.del?' <span class="chip chip-dead" style="margin-inline-start:4px">مرشّح للحذف</span>':'')+
        (r.warn?' <span class="tag" style="font-size:.65rem">'+r.warn+'</span>':'')+'</td>'+
      '<td class="n">'+(r.p==null?'—':r.p)+'</td>'+
      '<td class="n">'+r.s+'</td>'+
      '<td class="mono" style="font-size:.76rem;color:var(--slate)">'+r.f+'</td>'+
      '<td class="n"'+(r.u?' style="font-weight:600"':' style="color:var(--slate)"')+'>'+r.u+'</td>'+
      '<td class="n"'+(r.g?' style="font-weight:600;color:var(--sage-900)"':' style="color:var(--slate)"')+'>'+money(r.g)+'</td>'+
      '<td class="mono" style="font-size:.74rem;color:var(--slate)">'+r.o+'</td>'+
      '<td><span class="chip '+cls+'">'+lab+'</span></td>'+
    '</tr>';
  }).join('');
  emptyEl.hidden = rows.length > 0;
  countEl.innerHTML = 'يعرض <b class="num">'+rows.length+'</b> من <span class="num">'+ROWS.length+'</span> منتجًا مرصودًا بالاسم · التغطية الكاملة <span class="num">947</span>';
}
$('#q').addEventListener('input', e=>{ state.q = e.target.value.trim(); render(); });
$$('.fchip').forEach(b=> b.addEventListener('click', ()=>{
  $$('.fchip').forEach(x=> x.setAttribute('aria-pressed','false'));
  b.setAttribute('aria-pressed','true');
  state.f = b.dataset.f; render();
}));
$$('.sortable').forEach(th=> th.addEventListener('click', ()=>{
  const k = th.dataset.s;
  if (state.s === k) state.dir *= -1; else { state.s = k; state.dir = -1; }
  $$('.sortable').forEach(x=> x.setAttribute('aria-sort','none'));
  th.setAttribute('aria-sort', state.dir === -1 ? 'descending' : 'ascending');
  render();
}));
render();

/* ══ 7. عدّادات وأشرطة وظهور ══ */
function countUp(el){
  const target = parseFloat(el.dataset.count);
  const dec = +(el.dataset.dec || 0);
  const suf = el.dataset.suffix || '';
  if (REDUCED){ el.textContent = (dec? target.toFixed(dec) : NF.format(target)) + suf; return; }
  const dur = 1200, t0 = performance.now();
  (function tick(now){
    const k = Math.min((now - t0)/dur, 1);
    const e = 1 - Math.pow(1-k, 3);
    const v = target * e;
    el.textContent = (dec ? v.toFixed(dec) : NF.format(Math.round(v))) + suf;
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

const io = new IntersectionObserver(entries=>{
  entries.forEach(en=>{
    if (!en.isIntersecting) return;
    const el = en.target;
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
    $$('[data-w]', el).forEach(fillBar);
    io.unobserve(el);
  });
}, {threshold:.15, rootMargin:'0px 0px -40px 0px'});

function fillBar(b){
  const w = b.dataset.w + '%';
  if (REDUCED){ b.style.width = w; return; }
  b.style.transition = 'none';
  b.style.width = '0%';
  void b.offsetWidth;              /* فرض إعادة تخطيط قبل استئناف الانتقال */
  b.style.transition = '';
  requestAnimationFrame(()=>{ b.style.width = w; });
}
$$('.rev').forEach(el=> io.observe(el));

const chartIO = new IntersectionObserver(entries=>{
  entries.forEach(en=>{
    if (!en.isIntersecting) return;
    $$('.bar', en.target).forEach(b=> b.style.transform = 'scaleY(1)');
    const l = $('#rateLine', en.target); if (l) l.style.strokeDashoffset = 0;
    chartIO.unobserve(en.target);
  });
}, {threshold:.25});
if (priceHost) chartIO.observe(priceHost);

/* ══ 8. تتبّع القسم النشط ══ */
const links = $$('.nav-link');
const spy = new IntersectionObserver(entries=>{
  entries.forEach(en=>{
    if (!en.isIntersecting) return;
    links.forEach(a=> a.setAttribute('aria-current', String(a.getAttribute('href') === '#'+en.target.id)));
  });
}, {rootMargin:'-45% 0px -50% 0px'});
$$('section[id]').forEach(s=> spy.observe(s));

})();
