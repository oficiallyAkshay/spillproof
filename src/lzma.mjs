// Reads an .xz stream (one block, the LZMA2 filter) in this process: the packing of the LZMA data blocks (kind 0x80000008) of a
// disk image. Returns the unpacked bytes, or throws when the stream is damaged, uses another filter or would pass maxOut bytes.
const MAGIC = [0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00];

class Rc {
  constructor(buf, pos, end) { this.b = buf; this.p = pos + 5; this.end = end; this.range = 0xffffffff; this.code = ((buf[pos + 1] << 24) | (buf[pos + 2] << 16) | (buf[pos + 3] << 8) | buf[pos + 4]) >>> 0; if (buf[pos] !== 0 || pos + 5 > end) throw new Error('bad range coder'); }
  bit(probs, i) {
    const p = probs[i]; const bound = (this.range >>> 11) * p;
    let r;
    if (this.code < bound) { this.range = bound; probs[i] = p + ((2048 - p) >> 5); r = 0; } else { this.range = (this.range - bound) >>> 0; this.code = (this.code - bound) >>> 0; probs[i] = p - (p >> 5); r = 1; }
    if (this.range < 0x1000000) { if (this.p >= this.end) throw new Error('truncated'); this.range = (this.range << 8) >>> 0; this.code = ((this.code << 8) | this.b[this.p++]) >>> 0; }
    return r;
  }
  direct(n) {
    let r = 0;
    for (let i = 0; i < n; i++) {
      this.range >>>= 1; let t = 0; if (this.code >= this.range) { this.code = (this.code - this.range) >>> 0; t = 1; }
      r = ((r << 1) | t) >>> 0;
      if (this.range < 0x1000000) { if (this.p >= this.end) throw new Error('truncated'); this.range = (this.range << 8) >>> 0; this.code = ((this.code << 8) | this.b[this.p++]) >>> 0; }
    }
    return r;
  }
  tree(probs, off, bits) { let m = 1; for (let i = 0; i < bits; i++) m = (m << 1) | this.bit(probs, off + m); return m - (1 << bits); }
  rtree(probs, off, bits) { let m = 1; let r = 0; for (let i = 0; i < bits; i++) { const b = this.bit(probs, off + m); m = (m << 1) | b; r |= b << i; } return r; }
}

const fresh = (n) => new Uint16Array(n).fill(1024);
const newLen = () => ({ c: fresh(2), low: fresh(16 << 3), mid: fresh(16 << 3), high: fresh(256) });
function decLen(rc, l, ps) {
  if (!rc.bit(l.c, 0)) return rc.tree(l.low, ps << 3, 3);
  if (!rc.bit(l.c, 1)) return 8 + rc.tree(l.mid, ps << 3, 3);
  return 16 + rc.tree(l.high, 0, 8);
}

class Lzma {
  constructor(out) { this.out = out; this.n = 0; this.props(0x5d); }
  props(b) { if (b >= 225) throw new Error('bad props'); this.lc = b % 9; this.lp = ((b / 9) | 0) % 5; this.pb = (b / 45) | 0; this.reset(); }
  reset() {
    this.state = 0; this.reps = [0, 0, 0, 0];
    this.isMatch = fresh(12 << 4); this.isRep = fresh(12); this.g0 = fresh(12); this.g1 = fresh(12); this.g2 = fresh(12); this.rep0Long = fresh(12 << 4);
    this.slot = fresh(4 << 6); this.special = fresh(115); this.align = fresh(16);
    this.lit = fresh(0x300 << (this.lc + this.lp)); this.mLen = newLen(); this.rLen = newLen();
  }
  put(o) { if (this.n >= this.out.length) throw new Error('too large'); this.out[this.n++] = o; }
  // Decodes one chunk: `size` bytes of output from the range-coded bytes buf[pos, end).
  chunk(buf, pos, end, size, start) {
    const rc = new Rc(buf, pos, end); const stop = this.n + size; const out = this.out;
    if (stop > out.length) throw new Error('too large');
    const pbMask = (1 << this.pb) - 1; const lpMask = (1 << this.lp) - 1;
    while (this.n < stop) {
      const ps = (this.n - start) & pbMask; const s = this.state;
      if (!rc.bit(this.isMatch, (s << 4) + ps)) {
        const prev = this.n > start ? out[this.n - 1] : 0;
        const base = 0x300 * ((((this.n - start) & lpMask) << this.lc) + (prev >> (8 - this.lc)));
        let sym = 1;
        if (s >= 7) {
          let mb = out[this.n - this.reps[0] - 1];
          while (sym < 0x100) { const m = (mb >> 7) & 1; mb <<= 1; const b = rc.bit(this.lit, base + ((1 + m) << 8) + sym); sym = (sym << 1) | b; if (m !== b) break; }
        }
        while (sym < 0x100) sym = (sym << 1) | rc.bit(this.lit, base + sym);
        this.put(sym & 0xff); this.state = s < 4 ? 0 : s < 10 ? s - 3 : s - 6; continue;
      }
      let len;
      if (rc.bit(this.isRep, s)) {
        if (this.n === start) throw new Error('bad match');
        if (!rc.bit(this.g0, s)) {
          if (!rc.bit(this.rep0Long, (s << 4) + ps)) { this.state = s < 7 ? 9 : 11; this.put(out[this.n - this.reps[0] - 1]); continue; }
        } else {
          let d;
          if (!rc.bit(this.g1, s)) d = this.reps[1]; else { if (!rc.bit(this.g2, s)) d = this.reps[2]; else { d = this.reps[3]; this.reps[3] = this.reps[2]; } this.reps[2] = this.reps[1]; }
          this.reps[1] = this.reps[0]; this.reps[0] = d;
        }
        len = decLen(rc, this.rLen, ps); this.state = s < 7 ? 8 : 11;
      } else {
        this.reps[3] = this.reps[2]; this.reps[2] = this.reps[1]; this.reps[1] = this.reps[0];
        len = decLen(rc, this.mLen, ps); this.state = s < 7 ? 7 : 10;
        const slot = rc.tree(this.slot, Math.min(len, 3) << 6, 6);
        let dist = slot;
        if (slot >= 4) {
          const nb = (slot >> 1) - 1; dist = ((2 | (slot & 1)) << nb) >>> 0;
          if (slot < 14) dist += rc.rtree(this.special, dist - slot, nb);
          else { dist = (dist + (rc.direct(nb - 4) << 4)) >>> 0; dist += rc.rtree(this.align, 0, 4); }
          if (dist === 0xffffffff) throw new Error('end marker');
        }
        this.reps[0] = dist;
      }
      len += 2; const d = this.reps[0] + 1;
      if (d > this.n - start || this.n + len > stop) throw new Error('bad match');
      for (let i = 0; i < len; i++) out[this.n] = out[this.n++ - d];
    }
  }
}

export function unxz(buf, maxOut) {
  if (buf.length < 12 || MAGIC.some((v, i) => buf[i] !== v)) throw new Error('not an xz stream');
  let p = 12; const hdr = (buf[p] + 1) * 4;
  if (buf[p] === 0 || p + hdr > buf.length) throw new Error('bad block');
  const flags = buf[p + 1]; let q = p + 2;
  if (flags & 0x40) { while (buf[q] & 0x80) q++; q++; }
  if (flags & 0x80) { while (buf[q] & 0x80) q++; q++; }
  if ((flags & 3) !== 0 || buf[q] !== 0x21 || buf[q + 1] !== 1) throw new Error('not an LZMA2 stream');
  p += hdr;
  const out = Buffer.allocUnsafe(maxOut); const z = new Lzma(out); let start = 0; let needProps = true;
  for (;;) {
    const c = buf[p++]; if (c === undefined) throw new Error('truncated');
    if (c === 0) break;
    if (c < 0x80) {
      if (c > 2) throw new Error('bad chunk');
      const n = ((buf[p] << 8) | buf[p + 1]) + 1; p += 2; if (p + n > buf.length) throw new Error('truncated');
      if (c === 1) start = z.n;
      if (z.n + n > out.length) throw new Error('too large');
      buf.copy(out, z.n, p, p + n); z.n += n; p += n; continue;
    }
    const size = (((c & 0x1f) << 16) | (buf[p] << 8) | buf[p + 1]) + 1; const cs = ((buf[p + 2] << 8) | buf[p + 3]) + 1; p += 4;
    const mode = (c >> 5) & 3;
    if (mode === 3) start = z.n;
    if (mode >= 2) { z.props(buf[p++]); needProps = false; } else if (needProps) throw new Error('bad chunk'); else if (mode === 1) z.reset();
    if (p + cs > buf.length) throw new Error('truncated');
    z.chunk(buf, p, p + cs, size, start); p += cs;
  }
  return out.subarray(0, z.n);
}
