export const W = { t: 0 };
// Ficha técnica do carrinho: motor, turbo, rodas (tração e direção) e como isso muda o jeito de andar.
// Race Maker ecaR — criado por Diorge Terra
export const ENGINES = {
  l4: { n: '4 cilindros', ic: '🔧', d: 'Leve e esperto', maxv: .93, acc: 1.02 },
  v6: { n: 'V6', ic: '⚙️', d: 'Equilibrado', maxv: 1, acc: 1.06 },
  v8: { n: 'V8', ic: '🔥', d: 'Muita força, pesado nas curvas', maxv: 1.09, acc: 1.14, grip: -.06 },
  rotativo: { n: 'Rotativo', ic: '🌀', d: 'Gira alto, chega longe', maxv: 1.07, acc: 1 },
  eletrico: { n: 'Elétrico', ic: '⚡', d: 'Arrancada instantânea', maxv: .97, acc: 1.4 },
};
export const TURBOS = {
  nenhum: { n: 'Sem turbo', mult: 0, dur: 0, rech: 1 },
  turbo: { n: 'Turbo', mult: 1.32, dur: 2.2, rech: 6 },
  biturbo: { n: 'Biturbo', mult: 1.45, dur: 2.6, rech: 8 },
  nitro: { n: 'Nitro', mult: 1.62, dur: 1.6, rech: 10 },
};
export const WSTYLES = {
  normal: { n: 'Normais', grip: 1, maxv: 1, acc: 1, off: .6 },
  larga: { n: 'Largas', grip: 1.25, maxv: .97, acc: 1, off: .55 },
  grande: { n: 'Grandes', grip: .95, maxv: .98, acc: .95, off: .9 },
};
// demo (carrinhos de exemplo): 2 eixos fixos, frente u=.82, trás u=.18
export const defaultAxles = (wf = .82, wr = .18) => [{ u: wf, drive: false, steer: true }, { u: wr, drive: true, steer: false }];
export function driveName(axles) {
  const d = axles.filter(a => a.drive), f = d.some(a => a.u >= .5), r = d.some(a => a.u < .5);
  return f && r ? '4x4 (todas puxam)' : f ? 'Tração dianteira' : r ? 'Tração traseira' : 'Sem tração';
}
export function carStats(p = {}) {
  const E = ENGINES[p.engine] || ENGINES.v6, T = TURBOS[p.turbo] || TURBOS.turbo, S = WSTYLES[p.wstyle] || WSTYLES.normal;
  const ax = p.axles && p.axles.length ? p.axles : defaultAxles();
  const d = ax.filter(a => a.drive), f = d.some(a => a.u >= .5), r = d.some(a => a.u < .5);
  const sf = ax.some(a => a.steer && a.u >= .5), sr = ax.some(a => a.steer && a.u < .5);
  const awd = f && r, nd = d.length || 1, wing = (p.parts || []).some(x => x.k === 'aerofolio') ? 1.08 : 1;
  return {
    maxv: E.maxv * S.maxv * (1 + Math.min(.06, (nd - 1) * .02)), acc: E.acc * S.acc * (awd ? 1.08 : 1),
    grip: (1 + (E.grip || 0)) * S.grip * (awd ? 1.1 : 1) * wing * (1 + Math.min(.25, ((p.track ?? 1) - 1) * .35)),
    turn: (sf && sr ? 1.35 : sf || sr ? 1 : .55) * (f && !r ? .92 : 1) * (1 - ((p.wb ?? 1) - 1) * .45),
    drift: r && !f ? 1.6 : awd ? .8 : .6, off: S.off, turbo: T, drive: awd ? 'awd' : f ? 'fwd' : 'rwd',
  };
}
// rodas dos carrinhos de exemplo: estilo e quem vira/puxa
export function styleToyWheels(obj, p = {}) {
  const ws = obj.userData.wheels || [], st = p.wstyle || 'normal', ax = p.axles && p.axles.length ? p.axles : defaultAxles();
  const inner = obj.children[0];
  ws.forEach((w, k) => {
    const front = k < 2; const A = ax[front ? 0 : 1] || ax[0];
    w.userData = Object.assign(w.userData || {}, { steer: !!A.steer, drive: !!A.drive, axle: front ? 0 : 1 });
    if (w.userData.y0 == null) w.userData.y0 = w.position.y;
    w.scale.set(st === 'grande' ? 1.3 : 1, st === 'grande' ? 1.3 : 1, st === 'larga' ? 1.6 : st === 'grande' ? 1.2 : 1);
    w.position.y = w.userData.y0 * (st === 'grande' ? 1.3 : 1);
  });
  // carroceria sobe junto com as rodas grandes
  if (inner) inner.children.forEach(c => { if (ws.includes(c)) return; if (c.userData.y0 == null) c.userData.y0 = c.position.y; c.position.y = c.userData.y0 + (st === 'grande' ? .58 * .3 : 0); });
  obj.userData.axles = ax;
  return obj;
}
