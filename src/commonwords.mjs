// Ordinary-English filter for the word-list generator. A candidate that is a single
// all-letter token and either very short or an ordinary word is dropped BEFORE hashing,
// because it would flag every public file that uses the word. Multi-word n-grams and
// tokens with digits or punctuation are never filtered here.
import fs from 'node:fs';

export const SYSTEM_DICT = '/usr/share/dict/words';
export const MIN_ALPHA_LEN = 5;

// Fallback when the system dictionary is absent: common words that are also common project names.
const BUILTIN = ('about above across action after again agent alpha always among another answer anyone around artist atlas basic beacon before begin below better beyond binary black blank blue board bridge brief bright build button cache canvas carbon center chain change check chart chrome circle clean clear client clock cloud coast color column common compass config copy core craft create credit cross crown cycle daily dash data delta design detail device direct docs domain double draft dream drive early earth easy echo edge element email ember engine enter equal event every exact extra fabric factory field final first flash fleet flow focus force forest forge frame fresh front galaxy garden gather gentle global grain graph green group guard guide harbor helper hello hidden high honey horizon house human hybrid image index inner input island item jungle keeper kernel keys kind label lantern large later launch layer leaf learn level light linear listen little local logic lunar magic maker maple marble market master matrix media memory merge meta metal micro middle mind mirror mobile model modern moment moon motion mountain music native needle network never night noble north notes novel ocean office olive open orange order other outer paper parse path pearl phase pilot pixel plain planet plugin point polar portal power prime print private project proof public pulse quick quiet radar rapid raven reach ready real record relay report river robin rocket round route royal saber safe sand scale scout screen script search second secret seed sense setup shade shape sharp shell shift signal silver simple slate small smart solid sound source space spark speed spirit spring stack star state steel stone storm stream strong studio summer sunrise super swift table target teal tempo test thread tiger timber token tool total touch tower trace track trail tree trend true trust tunnel under union unity upper urban value vault velvet verify view village vision voice wander water wave white wide wild window winter wolf wonder world yellow young zero zone').split(' ');

export function loadCommon(dictFile = SYSTEM_DICT) {
  const set = new Set(BUILTIN);
  let source = 'builtin';
  try {
    for (const w of fs.readFileSync(dictFile, 'utf8').split('\n')) { const t = w.trim().toLowerCase(); if (/^[a-z]+$/.test(t)) set.add(t); }
    source = 'system';
  } catch { /* builtin only */ }
  return { has: (t) => set.has(t), source, size: set.size };
}

// true = drop the candidate (already lowercased and trimmed)
export function isOrdinary(common, t) {
  if (!/^[a-z]+$/.test(t)) return false;
  // A dictionary lists the singular: a plural of an ordinary word (actions, boxes) is ordinary too.
  return t.length < MIN_ALPHA_LEN || common.has(t) || (t.endsWith('s') && common.has(t.slice(0, -1))) || (t.endsWith('es') && common.has(t.slice(0, -2)));
}
