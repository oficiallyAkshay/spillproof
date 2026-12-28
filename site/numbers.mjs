// The numbers block of the site, Look A: one sentence, "spillproof has found N leaks.", and one redaction bar for each leak.
// The page ships every number as "not enough data yet" and the script fills it from products/spillproof.json on the
// footfall branch. A number the file does not hold as a whole count of zero or more stays "not enough data yet", never 0.

export const DATA_URL = 'https://raw.githubusercontent.com/oficiallyAkshay/spillproof/footfall/products/spillproof.json';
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

const cell = (key, cls = '') => `<span class="v nd ${cls}" data-k="${key}">${NO_DATA}</span>`;

export function section() {
  return `<section class="numbers" id="numbers" data-file="${DATA_URL}" data-max="${MAX_BARS}">
<h2>spillproof has found ${cell('found', 'big')} leaks.</h2>
<div class="bars" id="bars" aria-hidden="true"></div>
<dl class="rest">
  <div><dt>Repositories protected</dt><dd>${cell('repos')}</dd></div>
  <div><dt>Installs</dt><dd>${cell('installs')}</dd></div>
  <div><dt>Checks run</dt><dd>${cell('checks')}</dd></div>
  <div><dt>Leaks fixed</dt><dd>${cell('fixed')}</dd></div>
  <div><dt>Leaks still open</dt><dd>${cell('open')}</dd></div>
</dl>
<p class="src">Totals only, from people who chose to share. No one is counted twice, because spillproof keeps no install id.</p>
</section>`;
}

// Runs in the browser.
export const script = `(function(){
  var el=document.getElementById('numbers');if(!el||!el.dataset.file||!window.fetch)return;
  var short=${short.toString()};
  fetch(el.dataset.file,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||typeof d!=='object')return;
    [].forEach.call(el.querySelectorAll('[data-k]'),function(n){
      var v=d[n.dataset.k];
      if(typeof v!=='number'||!isFinite(v)||v<0||Math.floor(v)!==v)return;
      n.textContent=short(v);n.title=v.toLocaleString('en-US');n.classList.remove('nd');
      if(n.dataset.k==='found'){
        var b=document.getElementById('bars'),c=Math.min(v,Number(el.dataset.max)),f=document.createDocumentFragment();
        for(var i=0;i<c;i++){var s=document.createElement('i');s.style.width=(.7+((i*7)%5)*.3)+'rem';f.appendChild(s)}
        b.appendChild(f);
      }
    });
  }).catch(function(){});
})();`;
