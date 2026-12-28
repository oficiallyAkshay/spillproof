// The numbers block of the site: two panels (Reach, Leaks), each with one headline number and detail rows under it.
// The published page ships every number as "not enough data yet" and fills it from products/spillproof.json on the footfall branch.
// The preview (npm run preview) fills it with clearly marked SAMPLE numbers instead.

export const DATA_URL = 'https://raw.githubusercontent.com/oficiallyAkshay/spillproof/footfall/products/spillproof.json';
export const SAMPLE = { repos: 412, installs: 1280, checks: 58640, found: 733, fixed: 690, open: 43 };
export const NO_DATA = 'not enough data yet';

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

const cell = (key, sample, cls = '') => {
  const v = sample?.[key];
  return v === undefined
    ? `<span class="v nd ${cls}" data-k="${key}">${NO_DATA}</span>`
    : `<span class="v ${cls}" data-k="${key}" title="${v.toLocaleString('en-US')}">${short(v)}</span>`;
};

export function section(sample) {
  const c = (k, cls) => cell(k, sample, cls);
  return `<section class="numbers" id="numbers"${sample ? '' : ` data-file="${DATA_URL}"`}>
<h2>What spillproof has done so far</h2>
${sample ? '<p class="sample">SAMPLE NUMBERS for this preview. They are not real counts.</p>' : ''}
<div class="cols">
  <div class="pan"><p class="n">Reach</p>${c('repos', 'big')}<p class="bl">Repositories protected</p>
    <div class="nrow"><span>Installs</span>${c('installs')}</div>
    <div class="nrow"><span>Checks run</span>${c('checks')}</div></div>
  <div class="pan lk"><p class="n">Leaks</p>${c('found', 'big')}<p class="bl">Leaks found</p>
    <div class="nrow"><span>Leaks fixed</span>${c('fixed')}</div>
    <div class="nrow open"><span>Leaks still open</span>${c('open')}</div></div>
</div>
<p class="src">Totals only, from people who chose to share. No one is counted twice, because spillproof keeps no install id.</p>
</section>`;
}

// Runs in the browser: a number the file does not hold as a whole count of zero or more stays "not enough data yet".
export const script = `(function(){
  var el=document.getElementById('numbers');if(!el||!el.dataset.file||!window.fetch)return;
  var short=${short.toString()};
  fetch(el.dataset.file,{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||typeof d!=='object')return;
    [].forEach.call(el.querySelectorAll('[data-k]'),function(n){
      var v=d[n.dataset.k];
      if(typeof v!=='number'||!isFinite(v)||v<0||Math.floor(v)!==v)return;
      n.textContent=short(v);n.title=v.toLocaleString('en-US');n.classList.remove('nd');
    });
  }).catch(function(){});
})();`;
