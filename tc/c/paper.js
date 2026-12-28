// Terra Castelo — personagens de papelão no traço das cartas. Cada personagem = cabeça (4 expressões), corpo, braço com objeto, braço com cartas.
(function () {
const OUT = '#2a1a0e', TAN = '#dcc08e', SKIN = '#eab48e', SKIN2 = '#d9926b', GOLD = '#e6b85c', GOLD2 = '#b8862f', CREAM = '#f3e7c9',
  BROWN = '#6b3d1e', BROWN2 = '#4a2a12', BRASS = '#c9a25a', STEEL = '#b9c1ca', STEEL2 = '#7d8792', WOOD = '#8a5a32', WOOD2 = '#5e3c1e';
const PAD = 16;
let N = 0;
function part(vb, shapes, details = '', top = '') {
  const x = vb[0] - PAD, y = vb[1] - PAD, w = vb[2] + 2 * PAD, h = vb[3] + 2 * PAD, id = 'p' + (++N);
  return { vb, svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${x} ${y} ${w} ${h}" width="${w * 4}" height="${h * 4}">
<defs><g id="${id}">${shapes}</g></defs>
<use href="#${id}" xlink:href="#${id}" stroke="${OUT}" stroke-width="26" stroke-linejoin="round" fill="${OUT}"/>
<use href="#${id}" xlink:href="#${id}" stroke="${TAN}" stroke-width="18" stroke-linejoin="round" fill="${TAN}"/>
<g stroke="${OUT}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><use href="#${id}" xlink:href="#${id}"/>${details}</g>${top}</svg>` };
}
const pin = (x, y) => `<g><circle cx="${x}" cy="${y}" r="7" fill="${BRASS}" stroke="${OUT}" stroke-width="3"/><circle cx="${x - 2}" cy="${y - 2}" r="2.4" fill="#fff3c4"/><path d="M${x - 3} ${y + 2}h6" stroke="${GOLD2}" stroke-width="2"/></g>`;

// ---------------- definições ----------------
const C = {
 rei:     { name: 'Rei', skin: SKIN, beard: BROWN, beardDk: BROWN2, brow: BROWN2, hair: BROWN2, hat: 'crown', body: 'king', main: '#8a2331', main2: '#a8323f', dark: '#6a1824', sleeve: '#8a2331', cuff: CREAM, prop: 'scepter' , pants: '#6a1824', boot: '#3a2414' },
 rainha:  { name: 'Rainha', skin: '#f0c09a', fem: true, hair: '#7a3e1c', hairBack: true, brow: '#5a2e14', hat: 'tiara', body: 'gown', main: '#8a2331', main2: '#b0405a', dark: '#6a1824', sleeve: '#8a2331', cuff: CREAM, prop: 'rod' , pants: '#8a2331', boot: '#5e3c1e' },
 bruxa:   { name: 'Bruxa', skin: '#dfc0a0', fem: true, old: true, hair: '#e9e4da', hairBack: true, brow: '#9a9288', hat: 'witch', hatC: '#5e3c24', hatC2: '#3f2614', body: 'witch', main: '#6b4a30', main2: '#7d5a3c', dark: '#4a3220', sleeve: '#6b4a30', cuff: '#5a3e28', prop: 'staffCrystal', nose: 'long' , pants: '#4a3220', boot: '#2a1e14' },
 mago:    { name: 'Mago', skin: '#eab48e', beard: '#efece6', beardDk: '#b8b2a8', beardLong: true, brow: '#cfc9c0', hat: 'hood', hatC: '#5a3a8a', hatC2: '#3e2766', body: 'mage', main: '#5a3a8a', main2: '#6e4ca3', dark: '#3e2766', sleeve: '#5a3a8a', cuff: GOLD, prop: 'staffFire' , pants: '#3e2766', boot: '#3a2414' },
 cavaleiro:{ name: 'Cavaleiro', skin: '#eab48e', brow: BROWN2, hat: 'helm', body: 'armor', main: STEEL, main2: '#d4dae0', dark: STEEL2, sleeve: STEEL, cuff: STEEL2, hand: STEEL, prop: 'sword', stubble: true , pants: '#7d8792', boot: '#5a626c' },
 ladrao:  { name: 'Ladrão', skin: '#d9a47e', brow: '#3a2414', hat: 'hoodLow', hatC: '#4e3624', hatC2: '#33231a', mask: true, body: 'thief', main: '#5a4030', main2: '#8a8a86', dark: '#3a2a1e', sleeve: '#6a6a66', cuff: '#4e3624', prop: 'dagger' , pants: '#3a2a1e', boot: '#2a1e14' },
 minerador:{ name: 'Minerador', skin: '#e2a27c', beard: '#8a3f1c', beardDk: '#5e2a12', brow: '#5e2a12', hat: 'miner', body: 'miner', main: '#3f7a45', main2: '#4f9256', dark: '#2c5a32', sleeve: '#3f7a45', cuff: '#6b4426', prop: 'pickaxe' , pants: '#6b4426', boot: '#3a2414' },
 bardo:   { name: 'Bardo', skin: '#eab48e', brow: '#5a3418', hair: '#7a4a22', hat: 'beret', hatC: '#2f6fb3', body: 'bard', main: '#2f6fb3', main2: '#e6b85c', dark: '#1f4f86', sleeve: '#e6b85c', cuff: '#2f6fb3', prop: 'lute', pants: '#e6b85c', boot: '#5e3c1e' },
 taberneiro:{ name: 'Taberneiro', skin: '#e8a882', beard: null, brow: '#3a2414', hair: '#3a2414', hat: 'bald', must: true, body: 'apron', main: '#a8323f', main2: '#f3ead6', dark: '#7a1f2a', sleeve: '#e9dcc0', cuff: '#a8323f', prop: 'mug', pants: '#5e3c1e', boot: '#3a2414' },
 servical:{ name: 'Serviçal', skin: '#eab48e', brow: '#5a3418', hair: '#7a4a22', hat: 'cap', hatC: '#c9a25a', body: 'servant', main: '#8a6a3a', main2: '#f0e6d0', dark: '#5e4426', sleeve: '#8a6a3a', cuff: '#f0e6d0', prop: 'jug', pants: '#6b4426', boot: '#3a2414' },
 leproso: { name: 'Leproso', skin: '#c9b08a', brow: '#6a5a44', hat: 'rag', hatC: '#8a8270', hatC2: '#6a6454', body: 'rags', main: '#8a8270', main2: '#a49c88', dark: '#5e584a', sleeve: '#8a8270', cuff: '#e8e0cc', prop: 'bell', pants: '#6a6454', boot: '#4a443a', bandage: true },
 arqueiro:{ name: 'Arqueiro', skin: '#eab48e', brow: '#5a3418', hat: 'hoodPoint', hatC: '#3f7a45', hatC2: '#2c5a32', body: 'archer', main: '#3f7a45', main2: '#4f9256', dark: '#2c5a32', sleeve: '#3f7a45', cuff: '#6b4426', prop: 'bow', quiver: true , pants: '#6b4426', boot: '#3a2414' },
};

// ---------------- cabeça ----------------
const HEAD_VB = [-95, -160, 190, 245];
function head(d, expr = 'normal') {
  const skin = expr === 'angry' ? '#e88f78' : d.skin, ry = d.fem ? 45 : 48;
  let back = '', front = '', det = '', hatDet = '';
  if (d.hairBack) back += `<path d="M-50 -20 Q-66 30 -58 78 Q-30 70 -34 30 L34 30 Q30 70 58 78 Q66 30 50 -20Z" fill="${d.hair}"/>`;
  if (d.hat === 'hood' || d.hat === 'hoodLow' || d.hat === 'hoodPoint') back += `<ellipse cx="0" cy="-2" rx="60" ry="64" fill="${d.hatC}"/>`;
  if (d.quiver) back += `<g transform="rotate(18)"><rect x="34" y="-40" width="26" height="120" rx="6" fill="${WOOD2}"/></g><path d="M44 -62 L50 -86 L58 -60Z M58 -56 L68 -78 L72 -52Z" fill="#e8e2d0"/>`;
  const ears = !(d.hat || '').startsWith('hood') && d.hat !== 'helm' && !d.hairBack ? `<circle cx="-46" cy="4" r="11" fill="${skin}"/><circle cx="46" cy="4" r="11" fill="${skin}"/>` : '';
  const face = `<rect x="-15" y="34" width="30" height="34" rx="6" fill="${SKIN2}"/>${ears}<ellipse cx="0" cy="0" rx="${d.fem ? 42 : 45}" ry="${ry}" fill="${skin}"/>`;
  let beard = '';
  if (d.beard && d.beardLong) beard = `<path d="M-46 -2 Q-52 70 0 104 Q52 70 46 -2 Q32 24 0 26 Q-32 24 -46 -2Z" fill="${d.beard}"/>`;
  else if (d.beard) beard = `<path d="M-47 -4 Q-52 62 0 76 Q52 62 47 -4 Q32 24 0 26 Q-32 24 -47 -4Z" fill="${d.beard}"/>`;
  // chapéus
  if (d.hat === 'crown') front += `<path d="M-46 -40 L-46 -74 L-27 -52 L-13 -82 L0 -57 L13 -82 L27 -52 L46 -74 L46 -40Z" fill="${GOLD}"/><rect x="-48" y="-44" width="96" height="18" rx="4" fill="${GOLD}"/>`,
    hatDet += `<path d="M-48 -30 H48" stroke="${GOLD2}" stroke-width="3"/><circle cx="-24" cy="-35" r="5.5" fill="#b3263a"/><circle cx="0" cy="-35" r="6.5" fill="#2f6fb3"/><circle cx="24" cy="-35" r="5.5" fill="#b3263a"/><circle cx="-13" cy="-84" r="4.5" fill="${GOLD}"/><circle cx="13" cy="-84" r="4.5" fill="${GOLD}"/><circle cx="-46" cy="-76" r="4" fill="${GOLD}"/><circle cx="46" cy="-76" r="4" fill="${GOLD}"/>`;
  if (d.hat === 'tiara') front += `<path d="M-44 -6 Q-50 -50 0 -52 Q50 -50 44 -6 Q30 -32 0 -30 Q-30 -32 -44 -6Z" fill="${d.hair}"/><path d="M-30 -40 L-30 -62 L-15 -50 L0 -72 L15 -50 L30 -62 L30 -40Z" fill="${GOLD}"/><rect x="-32" y="-46" width="64" height="12" rx="4" fill="${GOLD}"/>`,
    hatDet += `<circle cx="0" cy="-40" r="5" fill="#b3263a"/><circle cx="0" cy="-74" r="4" fill="${GOLD}"/><path d="M-20 -22 Q-10 -30 0 -26 M20 -22 Q10 -30 0 -26" fill="none" stroke="#5a2e14" stroke-width="2.5"/>`;
  if (d.hat === 'witch') front += `<path d="M-46 -8 Q-52 -44 0 -46 Q52 -44 46 -8 Q30 -30 0 -28 Q-30 -30 -46 -8Z" fill="${d.hair}"/><path d="M-36 -50 Q-22 -96 6 -142 Q30 -150 44 -126 Q24 -128 22 -112 Q30 -80 38 -50Z" fill="${d.hatC}"/><ellipse cx="0" cy="-46" rx="84" ry="17" fill="${d.hatC2}"/>`,
    hatDet += `<path d="M-34 -58 Q0 -66 36 -58" fill="none" stroke="#a07a3a" stroke-width="8"/><rect x="-8" y="-68" width="16" height="14" rx="2" fill="none" stroke="${GOLD}" stroke-width="3"/>`;
  if (d.hat === 'hood') front += `<path d="M-58 50 Q-70 -40 -20 -78 L14 -128 L24 -76 Q66 -40 58 50 Q44 14 46 -8 Q30 -50 0 -52 Q-30 -50 -46 -8 Q-44 14 -58 50Z" fill="${d.hatC}"/>`,
    hatDet += `<path d="M-46 -8 Q-30 -50 0 -52 Q30 -50 46 -8" fill="none" stroke="${GOLD}" stroke-width="4"/><path d="M-8 -96 l4 -8 l4 8 l8 1 l-6 6 l2 8 l-8 -4 l-8 4 l2 -8 l-6 -6Z" fill="${GOLD}" stroke-width="2"/>`;
  if (d.hat === 'hoodLow') front += `<path d="M-60 44 Q-70 -50 0 -70 Q70 -50 60 44 Q46 10 46 -12 Q30 -44 0 -44 Q-30 -44 -46 -12 Q-46 10 -60 44Z" fill="${d.hatC}"/>`;
  if (d.hat === 'hoodPoint') front += `<path d="M-60 44 Q-70 -50 0 -70 Q40 -76 74 -96 Q58 -60 60 -30 Q66 10 60 44 Q46 10 46 -12 Q30 -44 0 -44 Q-30 -44 -46 -12 Q-46 10 -60 44Z" fill="${d.hatC}"/>`,
    hatDet += `<path d="M56 -70 Q70 -96 92 -112" fill="none" stroke="#c0392b" stroke-width="6"/>`;
  if (d.hat === 'helm') front += `<path d="M-56 46 Q-64 -56 0 -74 Q64 -56 56 46 L42 46 Q46 2 40 -20 Q20 -32 0 -32 Q-20 -32 -40 -20 Q-46 2 -42 46Z" fill="${STEEL}"/><path d="M-10 -72 Q0 -120 30 -126 Q14 -100 12 -72Z" fill="#b3263a"/>`,
    hatDet += `<path d="M0 -74 V-34" stroke="${STEEL2}" stroke-width="5"/><circle cx="-48" cy="20" r="3" fill="${OUT}"/><circle cx="48" cy="20" r="3" fill="${OUT}"/><circle cx="-42" cy="-30" r="3" fill="${OUT}"/><circle cx="42" cy="-30" r="3" fill="${OUT}"/><path d="M-30 -58 Q0 -66 30 -58" fill="none" stroke="#e8edf2" stroke-width="4"/>`;
  if (d.hat === 'beret') front += `<path d="M-50 -24 Q-60 -70 0 -66 Q56 -64 52 -26 Q30 -40 0 -38 Q-30 -40 -50 -24Z" fill="${d.hatC}"/><path d="M20 -60 Q60 -110 96 -100 Q60 -88 34 -52Z" fill="#c0392b"/>`,
    hatDet += `<path d="M30 -64 Q58 -98 88 -100" fill="none" stroke-width="2.5"/><path d="M-50 -30 Q0 -44 52 -30" fill="none" stroke="#e6b85c" stroke-width="5"/>`;
  if (d.hat === 'bald') front += `<path d="M-46 -6 Q-56 -20 -44 -34 L-36 -10Z M46 -6 Q56 -20 44 -34 L36 -10Z" fill="${d.hair}"/>`, hatDet += `<path d="M-14 -40 Q0 -46 14 -40" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>`;
  if (d.hat === 'cap') front += `<path d="M-48 -14 Q-50 -62 0 -62 Q50 -62 48 -14 Q30 -30 0 -28 Q-30 -30 -48 -14Z" fill="${d.hatC}"/>`, hatDet += `<path d="M-30 -48 Q0 -56 30 -48" fill="none" stroke="#a07a3a" stroke-width="3"/>`;
  if (d.hat === 'rag') front += `<path d="M-62 50 Q-72 -50 0 -72 Q72 -50 62 50 L52 40 L46 50 Q46 10 46 -12 Q30 -44 0 -44 Q-30 -44 -46 -12 Q-46 10 -46 50 L-54 40Z" fill="${d.hatC}"/>`, hatDet += `<path d="M-40 -50 l10 8 M30 -56 l-6 10 M-56 20 l8 2" stroke="${d.hatC2}" stroke-width="3"/>`;
  if (d.hat === 'miner') front += `<path d="M-50 -22 Q-50 -76 0 -78 Q50 -76 50 -22Z" fill="#d9a33a"/><ellipse cx="0" cy="-22" rx="62" ry="11" fill="#c08a2a"/><circle cx="0" cy="-56" r="13" fill="#fff2a8"/>`,
    hatDet += `<path d="M-30 -60 Q-26 -40 -30 -26 M30 -60 Q26 -40 30 -26" fill="none" stroke="#a87420" stroke-width="3"/><circle cx="0" cy="-56" r="6" fill="#ffd24a" stroke="none"/>`;
  // rosto
  let eyes, brows, mouth;
  const ec = d.mask ? '#fff' : OUT;
  if (expr === 'happy') { eyes = `<path d="M-24 -8 Q-16 -18 -8 -8 M8 -8 Q16 -18 24 -8" fill="none" stroke="${d.mask ? '#fff' : OUT}" stroke-width="5"/>`; brows = `<path d="M-26 -24 Q-16 -30 -6 -24 M6 -24 Q16 -30 26 -24" fill="none" stroke="${d.brow}" stroke-width="6"/>`; mouth = `<path d="M-14 30 Q0 48 14 30Z" fill="#7a1a22"/><path d="M-9 34 Q0 38 9 34" fill="none" stroke="#fff" stroke-width="3"/>`; }
  else if (expr === 'angry') { eyes = `<ellipse cx="-16" cy="-6" rx="4.5" ry="5" fill="${ec}" stroke="none"/><ellipse cx="16" cy="-6" rx="4.5" ry="5" fill="${ec}" stroke="none"/>`; brows = `<path d="M-28 -24 L-6 -14 M28 -24 L6 -14" fill="none" stroke="${d.brow}" stroke-width="7"/>`; mouth = `<path d="M-14 38 Q0 26 14 38" fill="none" stroke-width="5"/>`; }
  else if (expr === 'sad') { eyes = `<path d="M-22 -6 Q-16 -2 -10 -6 M10 -6 Q16 -2 22 -6" fill="none" stroke="${d.mask ? '#fff' : OUT}" stroke-width="5"/>`; brows = `<path d="M-26 -18 L-8 -26 M26 -18 L8 -26" fill="none" stroke="${d.brow}" stroke-width="6"/>`; mouth = `<path d="M-12 40 Q0 30 12 40" fill="none" stroke-width="4.5"/>`; }
  else if (expr === 'scared') { eyes = `<circle cx="-16" cy="-8" r="9" fill="#fff"/><circle cx="16" cy="-8" r="9" fill="#fff"/><circle cx="-14" cy="-6" r="3.4" fill="${OUT}" stroke="none"/><circle cx="14" cy="-6" r="3.4" fill="${OUT}" stroke="none"/>`; brows = `<path d="M-26 -26 Q-16 -34 -8 -24 M8 -24 Q16 -34 26 -26" fill="none" stroke="${d.brow}" stroke-width="6"/>`; mouth = `<ellipse cx="0" cy="36" rx="8" ry="10" fill="#7a1a22"/>`; }
  else { eyes = d.mask ? `<ellipse cx="-16" cy="-8" rx="7" ry="6" fill="#fff"/><ellipse cx="16" cy="-8" rx="7" ry="6" fill="#fff"/><circle cx="-14" cy="-8" r="3" fill="${OUT}" stroke="none"/><circle cx="18" cy="-8" r="3" fill="${OUT}" stroke="none"/>`
      : `<ellipse cx="-16" cy="-8" rx="4.5" ry="6" fill="${OUT}" stroke="none"/><ellipse cx="16" cy="-8" rx="4.5" ry="6" fill="${OUT}" stroke="none"/><circle cx="-14.5" cy="-10" r="1.6" fill="#fff" stroke="none"/><circle cx="17.5" cy="-10" r="1.6" fill="#fff" stroke="none"/>`;
    if (d.fem) eyes += `<path d="M-22 -14 l-5 -4 M22 -14 l5 -4" stroke-width="2.5"/>`;
    brows = `<path d="M-26 -22 Q-16 -27 -7 -22 M7 -22 Q16 -27 26 -22" fill="none" stroke="${d.brow}" stroke-width="${d.fem ? 4 : 6}"/>`; mouth = d.fem ? `<path d="M-8 30 Q0 37 8 30 Q0 33 -8 30Z" fill="#b03a48" stroke-width="3"/>` : `<path d="M-8 34 Q0 39 8 34" fill="none" stroke-width="4"/>`; }
  const must = d.must ? `<path d="M0 18 Q-26 6 -42 22 Q-20 32 0 24 Q20 32 42 22 Q26 6 0 18Z" fill="${d.hair}"/>` : '';
  const band = d.bandage ? `<path d="M-44 -26 L44 -10 L42 2 L-44 -14Z" fill="#efe8d6"/><path d="M-30 -20 l4 6 M0 -14 l4 6 M24 -10 l4 6" stroke="#c9bfa6" stroke-width="2"/>` : '';
  const mask = d.mask ? `<path d="M-46 -20 Q0 -30 46 -20 L44 4 Q0 -4 -44 4Z" fill="#1e1410"/>` : '';
  const nose = d.nose === 'long' ? `<path d="M-2 -6 Q14 14 4 22 Q-6 22 -6 12Z" fill="${SKIN2}"/>` : `<ellipse cx="0" cy="8" rx="${d.fem ? 6 : 9}" ry="${d.fem ? 5 : 8}" fill="${SKIN2}"/>`;
  const wrinkles = d.old ? `<path d="M-30 -14 q-6 -2 -10 2 M30 -14 q6 -2 10 2 M-20 24 q-6 4 -4 10 M20 24 q6 4 4 10" fill="none" stroke-width="2.5"/>` : '';
  const stub = d.stubble ? `<path d="M-30 20 Q-26 44 0 50 Q26 44 30 20" fill="none" stroke="#c58a68" stroke-width="10" opacity=".6"/>` : '';
  const beardDet = d.beard ? `<path d="M-30 30 Q-20 ${d.beardLong ? 70 : 52} -6 ${d.beardLong ? 90 : 60} M30 30 Q20 ${d.beardLong ? 70 : 52} 6 ${d.beardLong ? 90 : 60} M0 48 L0 ${d.beardLong ? 98 : 70}" fill="none" stroke="${d.beardDk}" stroke-width="3"/>` : '';
  const bmust = d.beard ? `<path d="M0 16 Q-20 4 -32 20 Q-14 28 0 20 Q14 28 32 20 Q20 4 0 16Z" fill="${d.beardDk}"/>` : '';
  det = `<circle cx="-27" cy="10" r="7" fill="#e8806f" opacity=".55" stroke="none"/><circle cx="27" cy="10" r="7" fill="#e8806f" opacity=".55" stroke="none"/>${stub}${wrinkles}${mask}${eyes}${brows}${beardDet}${mouth}${bmust}${must}${nose}${band}${hatDet}`;
  return part(HEAD_VB, back + face + beard + front, det);
}

// ---------------- corpo ----------------
const BODY_VB = [-110, -150, 220, 230];
function body(d) {
  const m = d.main, m2 = d.main2, dk = d.dark;
  let s = '', det = '';
  if (d.body === 'king') { s = `<path d="M-62 -118 Q-104 -40 -98 74 L98 74 Q104 -40 62 -118Z" fill="${m}"/><path d="M-42 -116 L42 -116 Q54 -20 52 74 L-52 74 Q-54 -20 -42 -116Z" fill="${m2}"/><path d="M-70 -118 Q-62 -94 -46 -90 Q-32 -82 -16 -90 Q0 -82 16 -90 Q32 -82 46 -90 Q62 -94 70 -118 Q0 -142 -70 -118Z" fill="${CREAM}"/>`;
    det = `<path d="M-80 -40 Q-84 10 -82 70 M80 -40 Q84 10 82 70" fill="none" stroke="${dk}" stroke-width="4"/><rect x="-11" y="-88" width="22" height="162" fill="${GOLD}"/><circle cx="0" cy="-66" r="3.5" fill="${OUT}"/><circle cx="0" cy="-44" r="3.5" fill="${OUT}"/><circle cx="0" cy="-22" r="3.5" fill="${OUT}"/><rect x="-52" y="14" width="104" height="16" fill="${BROWN}"/><rect x="-12" y="10" width="24" height="24" rx="3" fill="${GOLD}"/><path d="M-30 -110 l3 9 l3 -9 M24 -112 l3 9 l3 -9 M-54 -112 l3 8 l3 -8 M48 -110 l3 8 l3 -8" fill="${OUT}" stroke-width="2.5"/>`; }
  if (d.body === 'gown') { s = `<path d="M-52 -116 Q-70 -60 -60 -10 Q-96 30 -100 74 L100 74 Q96 30 60 -10 Q70 -60 52 -116 Q0 -130 -52 -116Z" fill="${m}"/><path d="M-32 -110 L32 -110 L20 0 L0 30 L-20 0Z" fill="${GOLD}"/><path d="M-56 -118 Q0 -136 56 -118 Q48 -100 30 -98 Q0 -92 -30 -98 Q-48 -100 -56 -118Z" fill="${CREAM}"/>`;
    det = `<path d="M-60 -10 Q0 10 60 -10" fill="none" stroke="${GOLD}" stroke-width="6"/><path d="M-20 -80 H20 M-16 -60 H16 M-12 -40 H12" stroke="${GOLD2}" stroke-width="3"/><path d="M-26 -104 Q0 -84 26 -104" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="0" cy="-90" r="6" fill="#b3263a"/><path d="M-70 40 Q-60 60 -66 74 M70 40 Q60 60 66 74 M-30 30 Q-30 56 -34 74 M30 30 Q30 56 34 74" fill="none" stroke="${dk}" stroke-width="4"/>`; }
  if (d.body === 'witch' || d.body === 'mage') { s = `<path d="M-58 -118 Q-92 -30 -88 74 L88 74 Q92 -30 58 -118 Q0 -134 -58 -118Z" fill="${m}"/>` + (d.body === 'mage' ? `<path d="M-66 -120 Q-40 -86 0 -84 Q40 -86 66 -120 Q30 -136 0 -134 Q-30 -136 -66 -120Z" fill="${dk}"/>` : `<path d="M-40 -118 Q-36 -80 -44 -40 L-30 -40 Q-26 -80 -28 -118Z M40 -118 Q36 -80 44 -40 L30 -40 Q26 -80 28 -118Z" fill="${C.bruxa.hair}"/>`);
    det = d.body === 'mage' ? `<path d="M0 -84 V74" stroke="${GOLD}" stroke-width="8"/><path d="M-50 -20 l3 -7 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5Z M44 20 l3 -7 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5Z M-30 40 l2 -5 l2 5 l5 1 l-4 3 l1 5 l-4 -2 l-4 2 l1 -5 l-4 -3Z" fill="${GOLD}" stroke-width="2"/><rect x="-60" y="10" width="120" height="12" fill="${dk}"/>`
      : `<rect x="-36" y="-30" width="26" height="22" fill="${d.main2}" transform="rotate(-8 -23 -19)"/><path d="M-30 -26 l4 4 M-22 -28 l4 4 M-16 -14 l4 4" stroke-width="2"/><path d="M-62 14 Q0 26 62 14" fill="none" stroke="#c9a25a" stroke-width="7"/><path d="M20 22 Q26 44 18 60 M30 22 Q38 40 34 56" fill="none" stroke="#c9a25a" stroke-width="5"/><path d="M-70 40 Q-64 60 -68 74 M64 30 Q58 56 62 74" fill="none" stroke="${dk}" stroke-width="4"/>`; }
  if (d.body === 'armor') { s = `<path d="M-50 -116 L50 -116 Q62 -20 56 74 L-56 74 Q-62 -20 -50 -116Z" fill="${m}"/><path d="M-36 -100 L36 -100 L34 74 L-34 74Z" fill="#c0392b"/><circle cx="-62" cy="-104" r="26" fill="${m2}"/><circle cx="62" cy="-104" r="26" fill="${m2}"/>`;
    det = `<path d="M-6 -80 H6 V-50 H26 V-38 H6 V10 H-6 V-38 H-26 V-50 H-6Z" fill="${GOLD}" stroke-width="3"/><rect x="-56" y="20" width="112" height="14" fill="${BROWN}"/><rect x="-10" y="16" width="20" height="22" rx="3" fill="${GOLD}"/><path d="M-80 -110 Q-62 -96 -44 -110 M44 -110 Q62 -96 80 -110" fill="none" stroke="${STEEL2}" stroke-width="3"/><circle cx="-62" cy="-118" r="3" fill="${OUT}"/><circle cx="62" cy="-118" r="3" fill="${OUT}"/>`; }
  if (d.body === 'thief') { s = `<path d="M-50 -116 L50 -116 Q60 -20 56 74 L-56 74 Q-60 -20 -50 -116Z" fill="${m2}"/><path d="M-50 -116 L-10 -116 L-6 74 L-56 74 Q-60 -20 -50 -116Z M50 -116 L10 -116 L6 74 L56 74 Q60 -20 50 -116Z" fill="${m}"/><path d="M-72 -110 Q0 -150 72 -110 Q60 -80 0 -84 Q-60 -80 -72 -110Z" fill="${C.ladrao.hatC}"/>`;
    det = `<rect x="-56" y="20" width="112" height="14" fill="#2a1e16"/><rect x="24" y="30" width="24" height="26" rx="5" fill="${BROWN}"/><rect x="-46" y="30" width="20" height="22" rx="5" fill="${BROWN}"/><path d="M-22 -100 v100 M22 -100 v100" stroke="#2a1e16" stroke-width="3" stroke-dasharray="6 6"/>`; }
  if (d.body === 'miner') { s = `<path d="M-50 -116 L50 -116 Q62 -20 56 74 L-56 74 Q-62 -20 -50 -116Z" fill="${m}"/><path d="M-36 -60 L36 -60 L40 74 L-40 74Z" fill="${BROWN}"/>`;
    det = `<path d="M-30 -116 L-30 -60 M30 -116 L30 -60" stroke="${BROWN2}" stroke-width="9"/><circle cx="-30" cy="-60" r="5" fill="${GOLD}"/><circle cx="30" cy="-60" r="5" fill="${GOLD}"/><rect x="-18" y="-30" width="36" height="28" rx="4" fill="none" stroke="${BROWN2}" stroke-width="3"/><path d="M-28 -108 Q0 -96 28 -108" fill="none" stroke="${dk}" stroke-width="4"/>`; }
  if (d.body === 'archer') { s = `<path d="M-50 -116 L50 -116 Q62 -20 60 74 L-60 74 Q-62 -20 -50 -116Z" fill="${m}"/><path d="M-60 -118 Q0 -140 60 -118 L52 -96 Q0 -80 -52 -96Z" fill="${C.arqueiro.hatC2}"/>`;
    det = `<path d="M-46 -100 L40 30" stroke="${WOOD2}" stroke-width="12"/><rect x="-58" y="20" width="116" height="14" fill="${WOOD2}"/><rect x="-10" y="16" width="20" height="22" rx="3" fill="${BRASS}"/><path d="M-40 -60 L-8 -100 M40 -60 L8 -100" fill="none" stroke="${d.dark}" stroke-width="4"/><path d="M-56 40 L-40 74 M56 40 L40 74 M-20 40 L-16 74 M20 40 L16 74" stroke="${d.dark}" stroke-width="4"/>`; }
  if (d.body === 'bard') { s = `<path d="M-50 -116 L50 -116 Q62 -20 58 74 L-58 74 Q-62 -20 -50 -116Z" fill="${m}"/><path d="M0 -116 L50 -116 Q62 -20 58 74 L0 74Z" fill="${m2}"/><path d="M-56 -118 Q0 -136 56 -118 L48 -100 Q0 -90 -48 -100Z" fill="#f3e7c9"/>`;
    det = `<rect x="-58" y="18" width="116" height="14" fill="${WOOD2}"/><circle cx="0" cy="25" r="8" fill="${GOLD}"/><path d="M-30 -80 l20 20 M-30 -60 l20 20 M30 -80 l-20 20 M30 -60 l-20 20" stroke="${d.dark}" stroke-width="3"/>`; }
  if (d.body === 'apron') { s = `<path d="M-58 -116 L58 -116 Q74 -20 70 74 L-70 74 Q-74 -20 -58 -116Z" fill="${m}"/><path d="M-40 -70 L40 -70 L48 74 L-48 74Z" fill="${m2}"/>`;
    det = `<path d="M-40 -70 L-46 -116 M40 -70 L46 -116" stroke="${m2}" stroke-width="10"/><path d="M-70 0 H70" stroke="${d.dark}" stroke-width="6"/><rect x="-22" y="10" width="44" height="30" rx="4" fill="none" stroke="#c9bfa6" stroke-width="3"/><path d="M-20 -40 l6 6 M10 -30 l8 4" stroke="#c9a28a" stroke-width="3"/>`; }
  if (d.body === 'servant') { s = `<path d="M-50 -116 L50 -116 Q60 -20 56 74 L-56 74 Q-60 -20 -50 -116Z" fill="${m}"/><path d="M-36 -20 L36 -20 L42 74 L-42 74Z" fill="${m2}"/>`;
    det = `<path d="M-56 -20 H56" stroke="${d.dark}" stroke-width="6"/><path d="M-10 -116 L0 -90 L10 -116" fill="none" stroke="${d.dark}" stroke-width="4"/>`; }
  if (d.body === 'rags') { s = `<path d="M-60 -118 Q-90 -20 -84 64 L-70 74 L-60 62 L-46 76 L-30 62 L-16 76 L0 62 L16 76 L30 62 L46 76 L60 62 L70 74 L84 64 Q90 -20 60 -118 Q0 -132 -60 -118Z" fill="${m}"/>`;
    det = `<rect x="-30" y="-70" width="22" height="20" fill="${m2}" transform="rotate(10 -19 -60)"/><rect x="18" y="-10" width="20" height="18" fill="${d.dark}" transform="rotate(-8 28 -1)"/><path d="M-60 10 Q0 22 60 10" fill="none" stroke="#6b4426" stroke-width="6"/>`; }
  return part(BODY_VB, s, det, pin(0, -112));
}

// ---------------- braços ----------------
const PROP_VB = [-70, -170, 140, 340], ARM_VB = [-40, -20, 80, 150];
function propArm(d) {
  const sleeve = `<path d="M-22 0 Q-30 52 -20 92 L20 92 Q30 52 22 0 Q0 -16 -22 0Z" fill="${d.sleeve}"/><rect x="-24" y="84" width="48" height="16" rx="7" fill="${d.cuff}"/>`;
  const hand = `<circle cx="0" cy="110" r="16" fill="${d.hand || d.skin}"/>`;
  let pr = '', pd = '';
  switch (d.prop) {
    case 'scepter': pr = `<rect x="-5" y="-66" width="10" height="210" rx="4" fill="${GOLD}"/><circle cx="0" cy="-74" r="15" fill="#b3263a"/>`; pd = `<circle cx="-5" cy="-79" r="4" fill="#ffb3b3" stroke="none"/>`; break;
    case 'rod': pr = `<rect x="-4" y="-40" width="8" height="180" rx="4" fill="${GOLD}"/><path d="M0 -70 Q16 -60 10 -44 Q0 -38 -10 -44 Q-16 -60 0 -70Z" fill="${GOLD}"/>`; pd = `<circle cx="0" cy="-54" r="5" fill="#b3263a"/>`; break;
    case 'staffCrystal': pr = `<path d="M-6 150 Q-10 40 -2 -60 Q-12 -80 -4 -96 L6 -94 Q12 -76 6 -60 Q10 40 6 150Z" fill="${WOOD}"/><path d="M0 -150 L16 -118 L0 -92 L-16 -118Z" fill="#9fd4f0"/>`; pd = `<path d="M0 -150 V-92 M-16 -118 H16" stroke-width="2.5"/><path d="M-30 -130 l4 -6 M30 -110 l6 -2 M-26 -96 l-6 2" stroke="#9fd4f0" stroke-width="4"/>`; break;
    case 'staffFire': pr = `<rect x="-6" y="-70" width="12" height="220" rx="5" fill="${WOOD}"/><path d="M0 -150 Q30 -110 22 -86 Q14 -70 0 -70 Q-14 -70 -22 -86 Q-30 -110 0 -150Z" fill="#f29a2e"/>`; pd = `<path d="M0 -122 Q12 -100 8 -88 Q4 -80 0 -80 Q-4 -80 -8 -88 Q-12 -100 0 -122Z" fill="#ffe27a"/><path d="M-12 -70 H12" stroke="${GOLD}" stroke-width="6"/>`; break;
    case 'sword': pr = `<path d="M-8 80 L-8 -120 L0 -150 L8 -120 L8 80Z" fill="#dfe5ea"/><rect x="-28" y="78" width="56" height="12" rx="4" fill="${GOLD}"/><rect x="-6" y="88" width="12" height="44" fill="${BROWN}"/><circle cx="0" cy="138" r="9" fill="${GOLD}"/>`; pd = `<path d="M0 -136 V70" stroke="${STEEL2}" stroke-width="3"/>`; break;
    case 'dagger': pr = `<path d="M-7 84 L-7 -6 L0 -30 L7 -6 L7 84Z" fill="#dfe5ea"/><rect x="-20" y="80" width="40" height="10" rx="4" fill="${BROWN2}"/>`; pd = `<path d="M0 -20 V76" stroke="${STEEL2}" stroke-width="2.5"/>`; break;
    case 'pickaxe': pr = `<rect x="-6" y="-80" width="12" height="230" rx="5" fill="${WOOD}"/><path d="M-66 -66 Q-30 -104 0 -100 Q30 -104 66 -66 Q30 -84 0 -80 Q-30 -84 -66 -66Z" fill="${STEEL}"/>`; pd = `<path d="M-40 -86 Q0 -96 40 -86" fill="none" stroke="#e8edf2" stroke-width="3"/>`; break;
    case 'lute': pr = `<ellipse cx="0" cy="40" rx="34" ry="44" fill="#c98a4a"/><rect x="-6" y="-120" width="12" height="130" fill="${WOOD2}"/><rect x="-10" y="-140" width="20" height="24" rx="3" fill="${WOOD2}"/>`; pd = `<circle cx="0" cy="34" r="12" fill="#3a2414"/><path d="M-3 -120 V60 M3 -120 V60" stroke="#efe6cc" stroke-width="1.5"/>`; break;
    case 'mug': pr = `<path d="M24 94 Q46 96 44 114 Q42 130 24 128Z" fill="#8a5a32"/><rect x="-26" y="84" width="52" height="56" rx="5" fill="#a0693a"/><path d="M-30 84 Q-16 72 0 78 Q16 70 30 84 Q24 92 0 90 Q-24 92 -30 84Z" fill="#fff6e0"/>`; pd = `<path d="M-26 104 H26 M-26 124 H26" stroke="#6b4426" stroke-width="4"/>`; break;
    case 'jug': pr = `<path d="M-20 70 Q-34 100 -26 140 L26 140 Q34 100 20 70 Q24 56 14 52 L-14 52 Q-24 56 -20 70Z" fill="#b8763e"/><path d="M22 78 Q44 86 30 116" fill="none" stroke="#2a1a0e" stroke-width="12"/><path d="M22 78 Q44 86 30 116" fill="none" stroke="#b8763e" stroke-width="5"/>`; pd = `<path d="M-24 100 H24" stroke="#8a5a2a" stroke-width="4"/>`; break;
    case 'bell': pr = `<rect x="-5" y="-60" width="10" height="200" rx="4" fill="${WOOD}"/><path d="M-22 -40 Q-22 -80 0 -82 Q22 -80 22 -40 L28 -30 L-28 -30Z" fill="${BRASS}"/>`; pd = `<circle cx="0" cy="-26" r="6" fill="${GOLD2}"/>`; break;
    case 'bow': pr = `<path d="M-6 -150 Q60 -20 -6 150 Q40 -20 -6 -150Z" fill="${WOOD}"/>`; pd = `<path d="M-6 -150 V150" stroke="#efe6cc" stroke-width="2.5"/><path d="M14 -80 l6 4 M14 80 l6 -4" stroke-width="3"/>`; break;
  }
  return part(PROP_VB, pr + sleeve + hand, pd + `<path d="M-12 108 Q0 100 12 108" fill="none" stroke="${SKIN2}" stroke-width="3"/>`, pin(0, 0));
}
function cardArm(d) {
  return part(ARM_VB, `<path d="M-22 0 Q-30 52 -20 92 L20 92 Q30 52 22 0 Q0 -16 -22 0Z" fill="${d.sleeve}"/><rect x="-24" y="84" width="48" height="16" rx="7" fill="${d.cuff}"/><circle cx="0" cy="110" r="16" fill="${d.hand || d.skin}"/>`, '', pin(0, 0));
}
const LEG_VB = [-24, -6, 48, 200];
function leg(d) {
  return part(LEG_VB, `<rect x="-16" y="0" width="32" height="160" rx="10" fill="${d.pants || '#5e3c1e'}"/><path d="M-20 150 L20 150 Q30 176 22 192 L-20 192Z" fill="${d.boot || '#3a2414'}"/>`, `<path d="M-20 160 H20" stroke="#00000040" stroke-width="3"/>`);
}
const FAN_VB = [-70, -30, 140, 110];
function fan(spread = 1, wine = '#8a2331') {
  const card = (r) => `<g transform="rotate(${r * spread} 0 60)"><rect x="-22" y="-10" width="44" height="64" rx="5" fill="${wine}"/></g>`;
  const cd = (r) => `<g transform="rotate(${r * spread} 0 60)"><rect x="-15" y="-3" width="30" height="50" rx="2" fill="none" stroke="${GOLD}" stroke-width="2.5"/><path d="M0 8 L9 22 L0 36 L-9 22Z" fill="${GOLD}" stroke-width="2"/></g>`;
  return part(FAN_VB, card(-28) + card(-10) + card(10) + card(28), cd(-28) + cd(-10) + cd(10) + cd(28));
}
window.TCHARS = { part, C, head, body, propArm, cardArm, fan, leg, pin: { head: [0, 62], body: [0, 60], prop: [0, 0], arm: [0, 0], fan: [0, 60], leg: [0, 0] } };
})();
// Terra Castelo — bonecos de papelão no lugar dos modelos 3D (mesma API das figuras: body, head, legs, limbs)
(function () {
const T = window.TCHARS, S = 0.33, RES = 2;
const KEY = { rei: 'rei', rainha: 'rainha', cav: 'cavaleiro', bruxa: 'bruxa', mago: 'mago', ladrao: 'ladrao', ae: 'arqueiro', min: 'minerador', bardo: 'bardo', taberneiro: 'taberneiro', servical: 'servical', leproso: 'leproso' };
const EXPRS = ['normal', 'happy', 'angry', 'scared', 'sad'];
const CACHE = {}, MATS = {}, SHARED = {};
function cut(id, p, pivot) {
  if (CACHE[id]) return CACHE[id];
  const P = 16, x = p.vb[0] - P, y = p.vb[1] - P, w = p.vb[2] + 2 * P, h = p.vb[3] + 2 * P;
  const c = document.createElement('canvas'); c.width = w * RES; c.height = h * RES;
  const a = document.createElement('canvas'); a.width = c.width; a.height = c.height;
  const tex = new THREE.CanvasTexture(c), al = new THREE.CanvasTexture(a);
  const img = new Image();
  img.onload = () => { const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height); const m = a.getContext('2d'); m.drawImage(c, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = '#fff'; m.fillRect(0, 0, a.width, a.height); tex.needsUpdate = true; al.needsUpdate = true; };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(p.svg);
  const geo = new THREE.PlaneGeometry(w / 100, h / 100); geo.translate(-(pivot[0] - (x + w / 2)) / 100, (pivot[1] - (y + h / 2)) / 100, 0);
  return (CACHE[id] = { geo, tex, al });
}
function mat(kind, d, tint) {
  const k = kind + '|' + (tint || 0) + '|' + d.tex.uuid; if (MATS[k]) return MATS[k];
  let m;
  if (kind === 'front') { m = new THREE.MeshLambertMaterial({ map: d.tex, alphaTest: 0.5 }); if (tint) { const c = new THREE.Color().setHSL((tint * 0.21) % 1, 0.55, 0.7); m.color.lerp(c, 0.28); } }
  else if (kind === 'edge') m = new THREE.MeshBasicMaterial({ color: 0x2a1a0e, alphaMap: d.al, alphaTest: 0.5, side: THREE.DoubleSide });
  else m = new THREE.MeshLambertMaterial({ color: 0xc9a273, alphaMap: d.al, alphaTest: 0.5, side: THREE.BackSide });
  return (MATS[k] = m);
}
function cutout(d, tint) {
  const g = new THREE.Group(); g.scale.setScalar(S);
  const f = new THREE.Mesh(d.geo, mat('front', d, tint)); g.add(f);
  const e = new THREE.Mesh(d.geo, mat('edge', d)); e.position.z = -0.02; g.add(e);
  const b = new THREE.Mesh(d.geo, mat('back', d)); b.position.z = -0.04; g.add(b);
  g.userData.paper = true; return g;
}
// recorte com desenho nos dois lados (bichos vistos de lado)
function cutout2(d, sc) {
  const g = new THREE.Group(); g.scale.setScalar(sc);
  const f = new THREE.Mesh(d.geo, mat('front', d)); g.add(f);
  const e = new THREE.Mesh(d.geo, mat('edge', d)); e.position.z = -0.03; g.add(e);
  const b = new THREE.Mesh(d.geo, mat('front', d)); b.rotation.y = Math.PI; b.scale.x = -1; b.position.z = -0.06; g.add(b);
  g.userData.paper = true; return g;
}
function build(g, k) {
  const D = T.C[k], tint = g.tint ? Math.round(g.tint * 10) / 10 : 0, pp = { k, expr: 'normal', react: null, heads: {} };
  g.children.forEach(c => { if (c.isMesh) c.visible = false; }); // objetos soltos feitos para o modelo antigo
  g.body.clear();
  const hips = new THREE.Group(); g.body.add(hips); pp.hips = hips;
  hips.add(cutout(cut(k + ':body', T.body(D), T.pin.body), tint));
  // cabeça (g.head fica na altura dos olhos: as lágrimas saem dos olhos)
  hips.add(g.head); g.head.position.set(0, (1.78 + 0.7) * S, 0.02); g.head.rotation.set(0, 0, 0);
  const hi = new THREE.Group(); hi.position.y = -0.7 * S; g.head.add(hi); pp.hi = hi;
  EXPRS.forEach(e => { const h = cutout(cut(k + ':h:' + e, T.head(D, e), T.pin.head), tint); h.visible = e === 'normal'; hi.add(h); pp.heads[e] = h; });
  // braços: o código antigo gira em X (para frente); aqui vira giro no plano do papel
  const shR = new THREE.Group(); shR.position.set(0.66 * S, 1.6 * S, 0.03); hips.add(shR);
  const aR = new THREE.Group(); shR.add(aR); aR.add(cutout(cut(k + ':prop', T.propArm(D), T.pin.prop), tint));
  const shL = new THREE.Group(); shL.position.set(-0.66 * S, 1.6 * S, 0.035); hips.add(shL);
  const aL = new THREE.Group(); shL.add(aL); aL.add(cutout(cut(k + ':arm', T.cardArm(D), T.pin.arm), tint));
  const fan = cutout(cut('fan', T.fan(0.85), T.pin.fan)); fan.position.set(0, -1.05 * S, 0.03); aL.add(fan); pp.fanM = fan;
  // pernas (aparecem quando a figura está de pé ou andando)
  g.legs.clear();
  const lL = new THREE.Group(), lR = new THREE.Group();
  [lL, lR].forEach((l, i) => { const c = cutout(cut(k + ':leg', T.leg(D), T.pin.leg), tint); l.add(c); l.position.set((i ? 0.24 : -0.24) * S, 0, -0.01); g.legs.add(l); });
  // pernas de quem está sentado: coxa de papelão dobrado (caixinha) apoiada no assento + canela pendurada no joelho
  const sl = new THREE.Group(); sl.position.set(0, 0.47, 0.0); g.add(sl); pp.sitLegs = sl; pp.sl = [];
  const robe = /king|gown|witch|mage|rags/.test(D.body), lapC = robe ? D.main : (D.pants || '#5e3c1e');
  const thM = new THREE.MeshLambertMaterial({ color: lapC }), thE = new THREE.LineBasicMaterial({ color: 0x2a1a0e });
  const thG = SHARED.thG || (SHARED.thG = new THREE.BoxGeometry(0.11, 0.075, 0.3)), thEdge = SHARED.thEdge || (SHARED.thEdge = new THREE.EdgesGeometry(SHARED.thG));
  [-1, 1].forEach(sx => {
    const th = new THREE.Mesh(thG, thM); th.position.set(sx * 0.068, 0.035, 0.15); th.add(new THREE.LineSegments(thEdge, thE)); sl.add(th);
    const knee = new THREE.Group(); knee.position.set(sx * 0.068, 0.06, 0.3); sl.add(knee);
    const shin = cutout(cut(k + ':leg', T.leg(D), T.pin.leg), tint); shin.scale.set(S * 0.95, S * 0.78, S); knee.add(shin);
    pp.sl.push(knee); });
  pp.legL = lL; pp.legR = lR; pp.aR = aR; pp.aL = aL;
  g.limbs = { armL: aL, armR: aR, legL: lL, legR: lR };
  g.pp = pp; g.userData.fig = true;
}
// textura de papelão (kraft): fibras + ondulado leve; multiplica a cor de cada objeto
function kraft(asCanvas) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#ececec'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) { g.fillStyle = 'rgba(0,0,0,.085)'; g.fillRect(x, 0, 7, 256); g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(x + 8, 0, 3, 256); }
  let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const x = r() * 256, y = r() * 256, l = 3 + r() * 9, a = r() * Math.PI; g.strokeStyle = r() < 0.5 ? 'rgba(90,60,30,.10)' : 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(60,40,20,.08)'; g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 2.5, 0, 7); g.fill(); }
  if (asCanvas) return c; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function flutes() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#c9a274'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#e2c39a'; g.fillRect(0, 0, 256, 10); g.fillRect(0, 54, 256, 10);
  g.strokeStyle = '#8f6a42'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= 256; x += 2) { const y = 32 + Math.sin(x / 256 * Math.PI * 16) * 18; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  g.strokeStyle = '#2a1a0e'; g.lineWidth = 3; g.strokeRect(0, 1.5, 256, 61);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
}
const P = window.PAPER = {
  env(scene) {
    if (!scene || scene.userData.paperEnv) return; scene.userData.paperEnv = 1;
    const K = kraft(), done = new Set(), KL = new THREE.Color('#d2ad7e'), KD = new THREE.Color('#8f6a42');
    // papelão cru: madeira, pedra e tons neutros viram papelão; cores fortes (bandeirolas, tapete, fogo) continuam como papel colorido
    const toKraft = (c) => { const h = {}; c.getHSL(h); const wood = h.h > 0.02 && h.h < 0.16, grey = h.s < 0.28; if (!(wood || grey)) return false;
      const k = KD.clone().lerp(KL, Math.min(1, Math.max(0, (h.l - 0.12) / 0.55))); c.copy(k); return true; };
    scene.traverse(o => {
      if (!o.isMesh || o.isOut) return; let p = o, skip = false; while (p) { if (p.userData && (p.userData.paper || p.userData.fig)) { skip = true; break; } p = p.parent; } if (skip) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(m => { if (!m || done.has(m) || m.transparent) return; done.add(m);
        if (m.isMeshToonMaterial && !m.map) { m.map = K; if (m.color) toKraft(m.color); m.needsUpdate = true; return; }
        // desenhos pintados (madeira, pedra, piso, paredes): mesmo traço, agora a caneta sobre papelão
        const im = m.map && m.map.image; if (m.isMeshToonMaterial && im && im.getContext && !im.userData) { im.userData = 1; const g = im.getContext('2d'), W = im.width, H = im.height;
          g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.restore();
          g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#d9b388'; g.fillRect(0, 0, W, H); g.restore();
          g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(kraft(true), 'repeat'); const sc = Math.max(1, W / 512); g.scale(sc, sc); g.fillRect(0, 0, W / sc, H / sc); g.restore();
          g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.18; g.fillStyle = '#e8c9a0'; g.fillRect(0, 0, W, H); g.restore();
          m.map.needsUpdate = true; } });
    });
    // luz mais branca e suave (cor real do papelão); o fogo continua alaranjado
    const LC = { 0x8a6a50: [0xd9d0c6, 1.15], 0xffc27a: [0xfff0d8, 1], 0xffb867: [0xffe6c6, 1], 0xffd59a: [0xfff2e0, 1], 0xff8a3a: [0xffa060, 0.85] };
    scene.traverse(o => { if (!o.isLight || o.userData.paperLit) return; const k = o.color.getHex(), m = LC[k]; if (m) { o.color.setHex(m[0]); o.userData.paperLit = 1; if (o.isAmbientLight) { o.userData.k = m[1]; } } });
    // fita crepe nas junções das paredes e pilares
    const tapeC = document.createElement('canvas'); tapeC.width = 128; tapeC.height = 40; { const g = tapeC.getContext('2d'); g.fillStyle = 'rgba(236,216,160,.92)'; g.fillRect(0, 4, 128, 32);
      for (let x = 0; x < 128; x += 4) { g.fillStyle = 'rgba(236,216,160,.92)'; g.fillRect(x, 1 + (x * 7 % 3), 4, 3); g.fillRect(x, 35 - (x * 5 % 3), 4, 4); }
      for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(180,150,100,.18)'; g.fillRect((i * 37) % 128, 6 + (i * 13) % 28, 6, 1); } }
    const tapeT = new THREE.CanvasTexture(tapeC), tapeM = new THREE.MeshLambertMaterial({ map: tapeT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const tapeG = new THREE.PlaneGeometry(0.5, 0.15);
    const T0 = [[-5.9, 0.6, -5.92, 0, 0.5], [-3.0, 3.1, -5.92, 0, -0.3], [-0.2, 1.4, -5.92, 0, 0.4], [2.4, 3.5, -5.92, 0, 0.2], [4.6, 0.8, -5.92, 0, -0.5], [5.6, 2.6, -5.92, 0, 0.9],
      [-5.92, 1.2, -3.5, Math.PI / 2, 0.3], [-5.92, 3.2, 0.8, Math.PI / 2, -0.4], [-5.92, 0.5, 3.6, Math.PI / 2, 0.6], [5.92, 2.0, -2.2, -Math.PI / 2, -0.3], [5.92, 3.4, 1.7, -Math.PI / 2, 0.45], [5.92, 0.7, 2.9, -Math.PI / 2, -0.6],
      [-1.0, 3.6, -5.92, 0, -0.8], [1.2, 0.35, -5.92, 0, 0.1]];
    T0.forEach(([x, y, z, ry, rz]) => { const t = new THREE.Mesh(tapeG, tapeM); t.position.set(x, y, z); t.rotation.set(0, ry, rz); t.renderOrder = 3; scene.add(t); });
  },
  tableEdge(SC) { // borda da mesa redonda: papelão ondulado aparecendo no corte
    if (!SC.table || !SC.Rt) return; const t = P.fl || (P.fl = flutes()); const R = SC.Rt + 0.004, n = Math.round(R * 2 * Math.PI / 0.22);
    const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set(n, 1); tt.wrapS = THREE.RepeatWrapping;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.085, 72, 1, true), new THREE.MeshLambertMaterial({ map: tt })); ring.position.y = 0.76; ring.userData.paper = true; SC.table.add(ring);
  },
  cut, cutout, cutout2,
  attach(g, v) {
    const k = KEY[g.key]; if (!k || !T) return false;
    if (!g.pp || g.pp.k !== k) build(g, k);
    const pp = g.pp; pp.v = v; pp.hipY = v === 'sit' ? 0.5 : 0.64; g.legs.children.forEach(l => l.position.y = 0.64);
    g.var = v; g.lp = null; return true;
  },
  react(g, kind, sec) { if (g && g.pp) g.pp.react = { kind, t: 0, dur: sec || 1.6 }; },
  fig(ent) { return typeof ent === 'string' && ent[0] === 'p' && window.SC && SC.figs ? SC.figs[+ent.slice(1)] : null; },
  update(dt, SC, cam) {
    const t = SC.t || 0, wp = new THREE.Vector3();
    // bichos de perfil: o papelão gira para mostrar o lado à câmera
    if (cam && P.bb) P.bb.forEach(o => { if (!o.root.visible) return; o.root.getWorldPosition(wp); const phi = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z), psi = o.root.rotation.y + o.off;
      let d = Math.atan2(Math.sin(phi - psi), Math.cos(phi - psi)); if (Math.abs(d) > Math.PI / 2) d = Math.atan2(Math.sin(d - Math.PI), Math.cos(d - Math.PI));
      o.W.rotation.y += (d * 0.8 - o.W.rotation.y) * Math.min(1, dt * 5); });
    if (SC.bird && SC.bird.visible) SC.bird.scale.x = (SC.bdir || 1) > 0 ? 1 : -1;
    if (SC.rat && SC.rat.visible && P.ratLegs) P.ratLegs.forEach((l, i) => l.rotation.z = Math.sin(t * 30 + i * Math.PI) * 0.6);
    (SC.allFigs || []).forEach((g, i) => {
      const pp = g.pp; if (!pp || !g.visible) return;
      const L = g.limbs;
      // conversão do giro antigo (X) para o plano do papel (Z)
      const xr = L.armR.rotation.x, xl = L.armL.rotation.x; L.armR.rotation.x = 0; L.armL.rotation.x = 0;
      let zR = -0.1 - xr * 0.9, zL = (pp.v === 'sit' ? 1.25 : 0.55) + xl * 0.6;
      const gl = L.legL.rotation.x, gr = L.legR.rotation.x; L.legL.rotation.x = 0; L.legR.rotation.x = 0; L.legL.rotation.z = -gl * 0.35; L.legR.rotation.z = -gr * 0.35;
      // copos e objetos que o código antigo pendura na mão
      L.armR.children.forEach(c => { if (!c.userData.paper && !c.userData.fixed) { c.userData.fixed = 1; c.position.y += 0.2; c.position.z = 0.06; } });
      let hipY = pp.hipY, rz = 0, spin = 0, expr = 'normal';
      if (g.ls) expr = (g.ls.state === 'cry' || g.ls.cryT > 0) ? 'sad' : 'normal';
      if (!g.ls && SC.cheerT > 0 && !SC.figs.includes(g)) expr = 'happy';
      if (SC.startle > 0) expr = 'scared';
      if (g.ls && g.ls.state === 'chase') expr = 'angry';
      const r = pp.react;
      if (r) {
        r.t += dt; const k = Math.min(1, r.t / r.dur), b = Math.sin(Math.PI * k);
        if (r.kind === 'happy' || r.kind === 'win') { expr = 'happy'; hipY += Math.abs(Math.sin(r.t * 11)) * 0.07 * b; zR -= 1.9 * b; if (r.kind === 'win') { zL = zL + (2.6 - zL) * b; spin = k < 0.5 ? Math.min(1, k * 4) * Math.PI * 2 : 0; } }
        else if (r.kind === 'angry') { expr = 'angry'; rz = Math.sin(r.t * 48) * 0.05 * b; zR -= 0.6 * b * (0.6 + 0.4 * Math.sin(r.t * 20)); hipY += Math.abs(Math.sin(r.t * 24)) * 0.02 * b; }
        else if (r.kind === 'scared') { expr = 'scared'; const dn = Math.min(1, r.t / 0.25) * (k < 0.8 ? 1 : (1 - k) / 0.2); hipY -= 0.2 * dn; rz = Math.sin(r.t * 40) * 0.015; }
        else if (r.kind === 'sad') { expr = 'sad'; hipY -= 0.02 * b; }
        else if (r.kind === 'play') { zL += 0.7 * b; hipY += 0.02 * b; }
        if (r.t >= r.dur) pp.react = null;
      }
      pp.hips.position.y = hipY + (pp.v === 'sit' ? Math.sin(t * 1.6 + i) * 0.006 : 0);
      // vira o papelão um pouco para a câmera (fica legível de qualquer lugar da mesa)
      let face = 0;
      if (cam && !(g.gk > 0.2)) { g.getWorldPosition(wp); let a = Math.atan2(cam.position.x - wp.x, cam.position.z - wp.z) - g.rotation.y - (g.parent && g.parent.rotation ? g.parent.rotation.y : 0); a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < 2.4) face = a * 0.6; }
      pp.face = (pp.face || 0) + (face - (pp.face || 0)) * Math.min(1, dt * 4);
      pp.hips.rotation.z = rz; pp.hips.rotation.y = spin + pp.face; g.legs.rotation.y = pp.face;
      // balanço das pernas sentadas: de vez em quando, mais rápido na vez do jogador e quando comemora
      pp.sitLegs.visible = pp.v === 'sit' && !g.legs.visible; pp.sitLegs.rotation.y = pp.face;
      if (pp.sitLegs.visible) { const hot = SC.turn === g.pid && SC.figs.includes(g); const amt = (r && (r.kind === 'happy' || r.kind === 'win')) ? 1 : hot ? 0.7 : Math.max(0, Math.sin(t * 0.35 + i * 1.7)) * 0.8;
        const sp = hot || (r && r.kind !== 'sad') ? 7 : 3.2; pp.sl.forEach((l, j) => { l.rotation.x = Math.max(-0.15, Math.sin(t * sp + i + j * Math.PI)) * 0.45 * amt; }); }
      L.armR.rotation.z = zR + Math.sin(t * 1.6 + i) * 0.03; L.armL.rotation.z = zL + Math.sin(t * 1.6 + i + 0.6) * 0.03;
      pp.fanM.rotation.z = -L.armL.rotation.z * 0.85;
      pp.fanM.visible = g.fan.visible !== false && !g.noCards && !g.ls && g.fanN !== 0;
      if (pp.expr !== expr) { pp.heads[pp.expr].visible = false; pp.heads[expr].visible = true; pp.expr = expr; }
    });
  },
  hook(SC) {
    if (SC._paperHooked) return; SC._paperHooked = true;
    const fp = SC.flyPlay, tr = SC.transfer, sy = SC.sync;
    SC.flyPlay = async function (pid, cards) { P.last = { pid, cards: cards || [], at: performance.now() }; const g = SC.figs[pid]; P.react(g, (cards || []).length >= 3 ? 'happy' : 'play', (cards || []).length >= 3 ? 1.8 : 0.7); return fp.apply(this, arguments); };
    SC.transfer = async function (from, to, n) {
      const gf = P.fig(from), gt = P.fig(to), lc = (P.last && performance.now() - P.last.at < 15000) ? P.last.cards : [];
      if (gf) P.react(gf, lc.includes('ladrao') ? 'angry' : (lc.includes('ae') || lc.includes('ad')) ? 'scared' : lc.includes('lep') || lc.includes('virus') ? 'sad' : 'sad', 1.8);
      const res = await tr.apply(this, arguments);
      if (gt) P.react(gt, 'happy', 1.4);
      return res;
    };
    try { P.env(SC.cat && SC.cat.parent); } catch (e) { console.warn('taverna', e); }
    if (P.animals) try { P.animals(SC); } catch (e) { console.warn('bichos', e); }
    const bd = SC.build; SC.build = function () { const r = bd.apply(this, arguments); try { P.tableEdge(SC); } catch (e) { console.warn(e); } return r; };
    SC.sync = function (G) { const r = sy.apply(this, arguments); if (G && G.winner !== null && G.winner !== undefined && P.wonFor !== G) { P.wonFor = G; const g = SC.figs[G.winner]; if (g) P.react(g, 'win', 3.2); } return r; };
  }
};
})();
// Terra Castelo — bichos da taverna em papelão (gato, cachorro, rato, morcego, pássaro), vistos de lado
(function () {
const part = window.TCHARS.part, OUT = '#2a1a0e';
const CAT = '#3d3531', CATW = '#eee2cf', PINK = '#d88a8a';
const DOG = '#8a5a32', DOGL = '#d9b98a', DOGD = '#3a2414';
const A = {
  catBody: () => part([-128, -76, 256, 152], `<ellipse cx="0" cy="0" rx="122" ry="70" fill="${CAT}"/><ellipse cx="82" cy="28" rx="44" ry="36" fill="${CATW}"/>`, `<path d="M-60 -50 q10 -8 20 0 M-30 -58 q10 -8 20 0 M-90 -24 q8 -8 16 0" fill="none" stroke="#5a504a" stroke-width="5"/>`),
  catHead: () => part([-62, -104, 150, 170], `<path d="M-34 -36 L-18 -100 L16 -50Z M8 -50 L40 -98 L54 -34Z" fill="${CAT}"/><circle cx="8" cy="0" r="56" fill="${CAT}"/><ellipse cx="46" cy="22" rx="30" ry="22" fill="${CATW}"/>`,
    `<path d="M-22 -48 L-16 -80 L2 -54Z M18 -54 L36 -82 L44 -44Z" fill="${PINK}" stroke-width="2.5"/><ellipse cx="72" cy="12" rx="9" ry="7" fill="${PINK}"/><path d="M70 22 Q64 34 54 32 M70 22 Q76 34 84 30" fill="none" stroke-width="3.5"/><path d="M50 18 L100 8 M50 24 L104 26 M48 30 L98 42" stroke="#fff" stroke-width="2"/>`),
  catEye: () => part([-14, -12, 28, 24], `<ellipse cx="0" cy="0" rx="12" ry="10" fill="#f2d24a"/>`, `<ellipse cx="2" cy="0" rx="3.5" ry="8" fill="${OUT}"/>`),
  catLeg: () => part([-18, -4, 40, 104], `<rect x="-15" y="-4" width="30" height="92" rx="12" fill="${CAT}"/><ellipse cx="6" cy="92" rx="18" ry="11" fill="${CATW}"/>`, ''),
  catTail: (tip) => part([-46, -17, 52, 34], `<rect x="-46" y="-15" width="52" height="30" rx="15" fill="${tip ? CATW : CAT}"/>`, ''),
  dogBody: () => part([-186, -96, 372, 192], `<ellipse cx="0" cy="0" rx="180" ry="90" fill="${DOG}"/><ellipse cx="120" cy="34" rx="64" ry="50" fill="${DOGL}"/>`, `<path d="M-120 -40 q14 -10 28 0 M-80 -56 q14 -10 28 0" fill="none" stroke="#6a4224" stroke-width="6"/><ellipse cx="-40" cy="-30" rx="40" ry="26" fill="#6a4224" stroke="none" opacity=".6"/>`),
  dogHead: () => part([-80, -82, 210, 160], `<circle cx="0" cy="0" r="76" fill="${DOG}"/><path d="M30 -10 Q120 -16 124 30 Q120 62 40 56Z" fill="${DOGL}"/>`,
    `<ellipse cx="120" cy="16" rx="16" ry="13" fill="${DOGD}"/><circle cx="22" cy="-22" r="10" fill="${OUT}"/><circle cx="25" cy="-25" r="3" fill="#fff" stroke="none"/><path d="M118 32 Q110 50 84 46" fill="none" stroke-width="4"/><path d="M-20 -60 q16 -10 30 0" fill="none" stroke="#6a4224" stroke-width="5"/>`),
  dogEar: () => part([-26, -10, 52, 110], `<path d="M-20 0 Q-30 70 -6 96 Q20 100 22 60 Q22 20 16 0Z" fill="#5a3a20"/>`, ''),
  dogLeg: () => part([-26, -6, 60, 162], `<rect x="-24" y="-6" width="48" height="150" rx="18" fill="${DOG}"/><ellipse cx="8" cy="148" rx="28" ry="16" fill="${DOGL}"/>`, ''),
  dogTail: () => part([-56, -20, 62, 40], `<rect x="-56" y="-18" width="62" height="36" rx="18" fill="${DOG}"/>`, ''),
  ratBody: () => part([-62, -62, 160, 104], `<ellipse cx="0" cy="0" rx="58" ry="34" fill="#7a726c"/><path d="M40 -26 Q96 -10 92 8 Q70 22 40 22Z" fill="#7a726c"/><circle cx="30" cy="-34" r="16" fill="#9a908a"/>`,
    `<circle cx="30" cy="-34" r="8" fill="#d8a0a0" stroke="none"/><circle cx="66" cy="-6" r="5" fill="${OUT}"/><circle cx="94" cy="6" r="6" fill="#d88a8a"/><path d="M80 8 L110 0 M80 12 L112 16" stroke="#ddd" stroke-width="1.5"/>`),
  ratTail: () => part([-90, -8, 180, 16], `<path d="M90 0 Q20 -10 -20 4 Q-60 14 -90 0" fill="none" stroke="#c9aaa4" stroke-width="10"/>`, ''),
  ratLeg: () => part([-8, -2, 16, 30], `<rect x="-6" y="-2" width="12" height="28" rx="5" fill="#6a625c"/>`, ''),
  batBody: () => part([-34, -46, 68, 92], `<path d="M-20 -30 L-26 -46 L-8 -34 Z M20 -30 L26 -46 L8 -34Z" fill="#2a2024"/><ellipse cx="0" cy="0" rx="22" ry="34" fill="#2a2024"/>`, `<circle cx="-8" cy="-14" r="4" fill="#ffcf4a" stroke="none"/><circle cx="8" cy="-14" r="4" fill="#ffcf4a" stroke="none"/><path d="M-6 -2 l3 5 l3 -5 M2 -2 l3 5 l3 -5" fill="#fff" stroke-width="1.5"/>`),
  batWing: () => part([0, -40, 160, 80], `<path d="M0 -20 Q60 -44 160 -30 Q140 -10 140 10 Q120 0 104 18 Q90 0 72 22 Q56 2 36 24 Q20 6 0 20Z" fill="#3a2e34"/>`, `<path d="M0 0 L140 -26 M40 -8 L72 20 M60 -16 L104 16" fill="none" stroke="#5a4a52" stroke-width="3"/>`),
  birdBody: () => part([-60, -40, 120, 70], `<path d="M-58 0 L-30 -8 Q-10 -30 22 -24 Q44 -20 46 -4 L60 2 L44 8 Q30 26 -6 22 Q-30 18 -58 0Z" fill="#6b4a36"/><path d="M-6 6 Q18 22 36 6 Q26 0 -6 6Z" fill="#e0904a"/>`, `<circle cx="28" cy="-12" r="4" fill="${OUT}"/><path d="M46 -4 L60 2 L44 8Z" fill="#e6b85c" stroke-width="2.5"/>`),
  birdWing: () => part([-50, -20, 100, 40], `<path d="M-48 0 Q-10 -24 48 -10 Q20 14 -48 0Z" fill="#4e3626"/>`, `<path d="M-20 -6 L26 -6 M-30 0 L16 2" stroke="#7a5a42" stroke-width="2.5"/>`),
};
const INVIS = new THREE.MeshBasicMaterial({ visible: false });
function hide(root) { root.traverse(o => { if (o.isMesh && !(o.parent && o.parent.userData.paper)) o.material = INVIS; }); }
function wrap(P, root, off) { const W = new THREE.Group(); root.children.slice().forEach(ch => W.add(ch)); root.add(W); (P.bb = P.bb || []).push({ root, W, off }); }
window.PAPER.animals = function (SC) {
  const P = window.PAPER, c = (id, p, pv) => P.cut('a:' + id, p, pv);
  const side = (grp, d, sc) => { const g = P.cutout2(d, sc); g.rotation.y = -Math.PI / 2; grp.add(g); return g; }; // desenho para +z (frente do bicho)
  const SCALE = 0.16;
  // gato
  if (SC.cat && !SC.cat.userData.paperDone) { SC.cat.userData.paperDone = 1; hide(SC.cat);
    side(SC.catBody, c('catBody', A.catBody(), [0, 0]), SCALE);
    side(SC.catHead, c('catHead', A.catHead(), [0, 0]), SCALE);
    SC.catEyes.forEach((eg, i) => { const sx = i ? 1 : -1; eg.position.set(sx * 0.008, 0.0, 0.046); const e = P.cutout(c('catEye', A.catEye(), [0, 0])); e.scale.setScalar(SCALE); e.rotation.y = sx * Math.PI / 2; eg.add(e); });
    SC.catLegs.forEach(L => side(L, c('catLeg', A.catLeg(), [0, 0]), SCALE));
    SC.catTail.forEach((s, i) => side(s, c('catTail' + (i === 6 ? 'w' : ''), A.catTail(i === 6), [0, 0]), SCALE)); wrap(P, SC.cat, Math.PI / 2); }
  // cachorro
  if (SC.dog && !SC.dog.userData.paperDone) { SC.dog.userData.paperDone = 1; hide(SC.dog);
    side(SC.dogBody, c('dogBody', A.dogBody(), [0, 0]), SCALE);
    side(SC.dogHead, c('dogHead', A.dogHead(), [0, 0]), SCALE);
    (SC.dogEars || []).forEach((ep, i) => { ep.position.x = (i ? 1 : -1) * 0.012; side(ep, c('dogEar', A.dogEar(), [0, 0]), SCALE); });
    SC.dogLegs.forEach(L => side(L, c('dogLeg', A.dogLeg(), [0, 0]), SCALE));
    SC.dogTail.forEach(s => side(s, c('dogTail', A.dogTail(), [0, 0]), SCALE)); wrap(P, SC.dog, Math.PI / 2); }
  // rato (corre ao longo de x)
  if (SC.rat && !SC.rat.userData.paperDone) { SC.rat.userData.paperDone = 1; hide(SC.rat);
    const b = P.cutout2(c('ratBody', A.ratBody(), [0, 0]), SCALE); b.position.y = 0.075; SC.rat.add(b);
    const tl = P.cutout2(c('ratTail', A.ratTail(), [90, 0]), SCALE); tl.position.set(0.09, 0, 0); SC.ratTail.add(tl);
    P.ratLegs = [-0.04, 0.04].map(x => { const l = new THREE.Group(); l.position.set(x, 0.03, 0.01); l.add(P.cutout2(c('ratLeg', A.ratLeg(), [0, 0]), SCALE)); SC.rat.add(l); return l; }); wrap(P, SC.rat, 0); }
  // morcego
  if (SC.bat && !SC.bat.userData.paperDone) { SC.bat.userData.paperDone = 1; hide(SC.bat);
    SC.bat.add(P.cutout2(c('batBody', A.batBody(), [0, 0]), SCALE * 1.4));
    SC.batW.forEach((pv, i) => { const w = P.cutout2(c('batWing', A.batWing(), [0, 0]), SCALE * 1.2); w.rotation.x = -Math.PI / 2; if (!i) w.scale.x *= -1; w.position.x = (i ? 1 : -1) * 0.02; pv.add(w); }); }
  // pássaro na janela
  if (SC.bird && !SC.bird.userData.paperDone) { SC.bird.userData.paperDone = 1; hide(SC.bird);
    SC.bird.add(P.cutout2(c('birdBody', A.birdBody(), [0, 0]), SCALE * 1.1));
    SC.wing.forEach((w, i) => { const wc = P.cutout2(c('birdWing', A.birdWing(), [0, 0]), SCALE * 1.1); wc.position.set(-w.position.x * 0.6, 0.01, 0.01); w.add(wc); }); }
};
})();
