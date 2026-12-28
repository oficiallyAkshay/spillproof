// The numbers block of the site, Look A: one sentence, "spillproof has found N leaks.", and one redaction bar for each leak.
// The page ships with no number: faded bars and one "not enough data yet". The script fills it from products/spillproof.json on
// the footfall branch of the Footfall repository. A number the file does not hold as a whole count of zero or more stays
// hidden with its label, never 0.

export const DATA_URL = 'https://raw.githubusercontent.com/oficiallyAkshay/footfall/footfall/products/spillproof.json';
export const NO_DATA = 'not enough data yet';
export const MAX_BARS = 1000; // a bar for each leak up to this many; the sentence always holds the whole count

// Short form of a count: 950 stays 950, 1,280 is 1.3k, 58,640 is 58.6k, 1,200,000 is 1.2m, 3,400,000,000 is 3.4b.
export function short(v) {
  const units = [[1e9, 'b'], [1e6, 'm'], [1e3, 'k']];
  for (let i = 0; i < units.length; i++) {
    const [size, suffix] = units[i];
    if (v < size) continue;
    const q = v / size;
    const r = Number(q.toFixed(q < 100 ? 1 : 0));
    if (r >= 1000 && i > 0) return short(r * size); // 999,999 rounds up to 1m, never 1000k
    return `${r}${suffix}`;
  }
  return String(v);
}

const PLACEHOLDER_BARS = 730; // the faded bars behind "not enough data yet"; they count nothing

const cell = (key) => `<span class="v" data-k="${key}"></span>`;

// Look A. The page opens with every number unread (html data-state="empty"); the script sets data-state="data" once
// the file gives the found count, and shows each other number that it holds as a whole count of zero or more.
export function section() {
  return `<section class="numbers" id="numbers" data-file="${DATA_URL}" data-max="${MAX_BARS}">
<div class="look-a">
  <h2 class="tl-head"><span class="has">spillproof has found <span class="tl-num" data-k="found"></span>&nbsp;leaks.</span><span class="none">What spillproof has found</span></h2>
  <div class="tl-card tl-sheet">
    <div class="tl-field">
      <span class="tl-scan" aria-hidden="true"></span>
      <svg id="tl-bars" aria-hidden="true" role="img" aria-label="One redaction bar for each leak found. Solid bars are fixed, outlined bars are still open."></svg>
      <p class="tl-nodata none">${NO_DATA}</p>
    </div>
    <ul class="tl-legend" data-group hidden>
      <li class="lg-fixed" data-row="fixed" hidden><i aria-hidden="true"></i>${cell('fixed')} fixed</li>
      <li class="open lg-open" data-row="open" hidden><i aria-hidden="true"></i>${cell('open')} still open</li>
    </ul>
  </div>
  <div class="tl-reach" data-group hidden>
    <p class="n">Reach</p>
    <dl>
      <div data-row="repos" hidden><dt>Repositories protected</dt><dd>${cell('repos')}</dd></div>
      <div data-row="checks" hidden><dt>Checks run</dt><dd>${cell('checks')}</dd></div>
      <div data-row="installs" hidden><dt>Installs</dt><dd>${cell('installs')}</dd></div>
    </dl>
  </div>
</div>
<p class="src"><span class="has">Totals only, from people who chose to share. No one is counted twice, because spillproof keeps no install id.</span><span class="none">Totals from people who chose to share.</span></p>
</section>`;
}

// Runs in the browser.
export const script = `(function(){
  var sec=document.getElementById('numbers');if(!sec||!sec.dataset.file||!window.fetch)return;
  var root=document.documentElement,svg=document.getElementById('tl-bars'),NS='http://www.w3.org/2000/svg';
  var short=${short.toString()};
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window);
  var found=0,open=0,max=Number(sec.dataset.max),lastW=0,played=false;
  function whole(v){return typeof v==='number'&&isFinite(v)&&v>=0&&Math.floor(v)===v}
  function draw(){
    var W=Math.floor(svg.parentNode.clientWidth);if(!W||W===lastW)return;lastW=W;
    var has=root.dataset.state==='data',n=has?Math.min(found,max):${PLACEHOLDER_BARS},o=has?Math.min(open,n):0;
    var z=W<500?{min:6,max:22,h:7,row:12,gap:3}:W<800?{min:9,max:32,h:9,row:15,gap:4}:{min:11,max:38,h:11,row:19,gap:6};
    var seed=7,rnd=function(){seed=(seed*16807)%2147483647;return seed/2147483647};
    var openAt={};for(var k=0;k<o;k++)openAt[Math.min(n-1,Math.floor((k+.5)*n/o))]=1;
    var i=0,line=0,y=1,left=5,frag=document.createDocumentFragment();
    while(i<n){
      var g=document.createElementNS(NS,'g');g.style.setProperty('--l',line);
      var last=--left===0,end=last?W*(.35+rnd()*.35):W,x=1;
      while(i<n){
        var w=Math.round(z.min+rnd()*(z.max-z.min));
        if(x+w>end-1){var rest=Math.floor(end-1-x);if(last||rest<z.min)break;w=rest}
        var r=document.createElementNS(NS,'rect');
        r.setAttribute('x',x);r.setAttribute('y',y);r.setAttribute('width',w);r.setAttribute('height',z.h);r.setAttribute('rx',2);
        if(openAt[i])r.setAttribute('class','o');
        g.appendChild(r);x+=w+z.gap;i++;
      }
      frag.appendChild(g);line++;y+=z.row;
      if(last){y+=z.row*.7;left=4+Math.floor(rnd()*4)}
    }
    svg.textContent='';svg.appendChild(frag);
    var H=Math.max(0,Math.ceil(y-z.row+z.h+1));
    svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('height',H);
    svg.style.setProperty('--step',(1400/line).toFixed(1)+'ms');
  }
  function play(){
    if(played||still)return;played=true;svg.classList.add('arm');
    var io=new IntersectionObserver(function(es){
      if(!es[0].isIntersecting)return;io.disconnect();void svg.getBoundingClientRect();
      svg.classList.add('go');sec.querySelector('.tl-scan').classList.add('run');
    },{rootMargin:'0px 0px -30% 0px'});
    io.observe(sec.querySelector('.tl-sheet'));
  }
  draw();addEventListener('resize',draw);
  fetch(sec.dataset.file,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||typeof d!=='object'||d.status!=='ok')return;
    var g=function(k){return d[k]||{}},im=g('impact');
    var at={found:im.found,fixed:im.fixed,open:im.open,repos:g('adoption').repos,checks:g('usage').checks,installs:d.installs_sending};
    [].forEach.call(sec.querySelectorAll('[data-k]'),function(n){
      var v=at[n.dataset.k];if(!whole(v))return;
      n.textContent=short(v);n.title=v.toLocaleString('en-US');
      var row=n.closest('[data-row]');if(row){row.hidden=false;n.closest('[data-group]').hidden=false}
    });
    if(!whole(at.found))return;
    found=at.found;if(whole(at.open))open=at.open;
    root.dataset.state='data';
    svg.removeAttribute('aria-hidden');lastW=0;draw();play();
  }).catch(function(){});
})();`;
