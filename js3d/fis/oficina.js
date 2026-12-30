// 🔧 Oficina — núcleo de veículos por peças, com física, quebra, conserto, carga e água.
// Não desenha nada e não conhece a tela: recebe o motor de física (Rapier) e fichas de peças.
// Criado por Diorge Terra
//
// Ficha de veículo: { n:'Nome', susp:'sem|normal|reforcado', reboque?:true, p:[[tipo, x, y, z, cor?], ...] }
//   Também aceita: cor e virada por peça, e f:[[i,j],...] com os fios (veja sistemas.js).
//   x,y,z = canto inferior da peça, em células de 40 cm. x: lado (positivo = esquerda do motorista), y: cima, z: frente.
// Para outro jogo: new Mundo(RAPIER), mundo.veiculo(ficha, pos, giro), mundo.passo(), e desenhar mundo.ents.

import * as AR from './articula.js';
import * as AV from './avancado.js';
export { AR };
import { rede, helice, pas, asa, vir, VIRA, DIRS } from './sistemas.js';
export const C = .4;                       // tamanho da célula, em metros
const G = 9.81, DT = 1 / 60;

// t: tamanho em células [largura, altura, comprimento]; m: massa em kg; r: resistência em kN
const PECAS0 = {
  chassi:    { n: 'Plataforma',   t: [4, 1, 4], m: 260, r: 1500, cor: '#4b5560', g: 1 },
  longarina: { n: 'Longarina',    t: [2, 1, 4], m: 140, r: 1300, cor: '#4b5560', g: 1 },
  bloco:     { n: 'Bloco',        t: [1, 1, 1], m: 35,  r: 700,  cor: '#5d6873', g: 1 },
  lataria:   { n: 'Lataria',      t: [2, 1, 2], m: 22,  r: 170,  cor: '#d8402f', g: 1 },
  cabine:    { n: 'Cabine',       t: [6, 5, 4], m: 380, r: 1e9,  cor: '#d8402f', cab: 1 },
  cabTrator: { n: 'Cabine de trator', t: [4, 5, 3], m: 230, r: 1e9, cor: '#2f8f3e', cab: 1 },
  motor:     { n: 'Motor',        t: [2, 2, 4], m: 420, r: 750,  cor: '#2f8f3e', kw: 110 },
  motorG:    { n: 'Motor grande', t: [4, 2, 3], m: 640, r: 800,  cor: '#d8402f', kw: 230 },
  rodaP:     { n: 'Roda pequena', t: [1, 2, 2], m: 30,  r: 330,  cor: '#e8c341', roda: .4 },
  rodaM:     { n: 'Roda média',   t: [1, 3, 3], m: 80,  r: 450,  cor: '#d9dde0', roda: .6 },
  rodaG:     { n: 'Roda de trator', t: [1, 5, 5], m: 260, r: 650, cor: '#e8c341', roda: 1 },
  peso:      { n: 'Contrapeso',   t: [4, 2, 1], m: 1000, r: 900,  cor: '#33383d', g: 1 },
  cacamba:   { n: 'Caçamba com pistão', t: [6, 2, 10], m: 460, r: 1500, cor: '#e09a2b', acao: 'cacamba' },
  pa:        { n: 'Pá com garra', t: [2, 2, 1], m: 150, r: 1100, cor: '#e8c341', acao: 'pa' },
  tanque:    { n: "Tanque d'água", t: [4, 4, 6], m: 320, r: 900,  cor: '#3f8fd0', agua: 3000 },
  engate:    { n: 'Engate',       t: [2, 1, 1], m: 30,  r: 1200, cor: '#33383d', engate: 1 },
  foguete:   { n: 'Foguete auxiliar', t: [2, 2, 3], m: 120, r: 500,  cor: '#e9ecef', empuxo: 42000, g: 1 },
  // acabamento: cai primeiro e protege o resto
  parachoque: { n: 'Para-choque', t: [6, 1, 1], m: 24, r: 330, cor: '#c9d0d6', amort: 1, g: 1 },
  paralama:  { n: 'Para-lama',    t: [1, 1, 4], m: 7,   r: 260,  cor: '#d8402f', amort: 1, g: 1 },
  // estrutura leve
  fuselagem: { n: 'Fuselagem',    t: [2, 2, 4], m: 40,  r: 420,  cor: '#f2f2ee', g: 1 },
  cauda:     { n: 'Cauda',        t: [2, 2, 4], m: 25,  r: 360,  cor: '#f2f2ee', g: 1 },
  bico:      { n: 'Bico',         t: [2, 2, 2], m: 14,  r: 260,  cor: '#d8402f', g: 1 },
  trelica:   { n: 'Treliça leve', t: [1, 1, 4], m: 8,   r: 420,  cor: '#8d979f', g: 1 },
  cockpit:   { n: 'Cabine de avião', t: [2, 4, 4], m: 120, r: 1e9, cor: '#f2f2ee', cab: 1 },
  capsula:   { n: 'Cápsula',      t: [4, 4, 4], m: 180, r: 1e9,  cor: '#f2f2ee', cab: 1 },
  receptor:  { n: 'Controle remoto', t: [2, 1, 2], m: 10, r: 1e9, cor: '#33383d', cab: 1 },
  // mais peças de estrutura e acabamento
  vigaL:     { n: 'Viga longa',   t: [1, 1, 8], m: 60,  r: 900,  cor: '#4b5560', g: 1 },
  baseG:     { n: 'Plataforma grande', t: [6, 1, 8], m: 520, r: 1500, cor: '#4b5560', g: 1 },
  placa:     { n: 'Placa de aço', t: [4, 1, 2], m: 90,  r: 900,  cor: '#8d979f', g: 1 },
  cunha:     { n: 'Cunha',        t: [2, 2, 2], m: 40,  r: 400,  cor: '#d8402f', g: 1 },
  cubo:      { n: 'Bloco grande', t: [2, 2, 2], m: 180, r: 1100, cor: '#5d6873', g: 1 },
  tubo:      { n: 'Tubo',         t: [1, 1, 4], m: 18,  r: 420,  cor: '#c9d0d6', g: 1 },
  tuboC:     { n: 'Tubo curto',   t: [1, 1, 2], m: 9,   r: 400,  cor: '#c9d0d6', g: 1 },
  vidro:     { n: 'Painel de vidro', t: [4, 3, 1], m: 26, r: 90, cor: '#a8dcf0', g: 1 },
  grade:     { n: 'Grade',        t: [4, 3, 1], m: 16,  r: 260,  cor: '#33383d', g: 1 },
  teto:      { n: 'Teto',         t: [6, 1, 6], m: 48,  r: 260,  cor: '#d8402f', g: 1 },
  porta:     { n: 'Porta',        t: [1, 4, 3], m: 26,  r: 260,  cor: '#d8402f', g: 1 },
  banco:     { n: 'Banco',        t: [2, 3, 2], m: 18,  r: 260,  cor: '#33383d' },
  farol:     { n: 'Farol',        t: [1, 1, 1], m: 3,   r: 160,  cor: '#fff2b0', g: 1 },
  escada:    { n: 'Escada',       t: [2, 6, 1], m: 14,  r: 300,  cor: '#e8c341', g: 1 },
  barril:    { n: 'Barril',       t: [2, 3, 2], m: 22,  r: 300,  cor: '#2f6fc8', g: 1 },
  cesto:     { n: 'Cesto de carga', t: [4, 3, 4], m: 40, r: 300, cor: '#8d979f' },
  escape:    { n: 'Escapamento',  t: [1, 4, 1], m: 8,   r: 260,  cor: '#c9d0d6', g: 1 },
  bandeira:  { n: 'Bandeira',     t: [1, 6, 1], m: 3,   r: 200,  cor: '#2f8f3e' },
  // voo
  asa:       { n: 'Asa',          t: [8, 1, 4], m: 40,  r: 260,  cor: '#f2f2ee', S: 5.12, camb: .28, lim: 34 },
  asaPonta:  { n: 'Ponta de asa com aileron', t: [6, 1, 4], m: 28, r: 220, cor: '#d8402f', S: 3.84, camb: .28, lim: 26, sup: 'ail' },
  profundor: { n: 'Profundor',    t: [5, 1, 3], m: 14,  r: 200,  cor: '#d8402f', S: 2.4, camb: 0, lim: 20, sup: 'prof' },
  leme:      { n: 'Leme',         t: [2, 4, 3], m: 13,  r: 200,  cor: '#d8402f', S: 1.9, camb: 0, lim: 20, sup: 'leme' },
  aerofolio: { n: 'Aerofólio',    t: [6, 2, 2], m: 18,  r: 240,  cor: '#22262a', S: 1.9, camb: -1.1, lim: 40 },
  helice:    { n: 'Hélice de avião', t: [2, 2, 1], m: 20, r: 200, cor: '#33383d', D: 2.2, g: 1 },
  rotor:     { n: 'Rotor de helicóptero', t: [2, 2, 2], m: 60, r: 380, cor: '#33383d', D: 7, ax: 1 },
  rotorP:    { n: 'Rotor de drone', t: [2, 1, 2], m: 12, r: 240, cor: '#e87a24', D: 2, ax: 1 },
  rotorCauda: { n: 'Rotor de cauda', t: [1, 2, 2], m: 12, r: 220, cor: '#33383d', D: 1.3, ax: 0, cauda: 1 },
  trem:      { n: 'Trem de pouso', t: [1, 4, 2], m: 28, r: 420,  cor: '#8d979f', roda: .3, trem: 1 },
  tremN:     { n: 'Trem do nariz', t: [2, 4, 2], m: 25, r: 380,  cor: '#8d979f', roda: .3, trem: 1 },
  esqui:     { n: 'Esqui de pouso', t: [1, 3, 8], m: 25, r: 520, cor: '#59636d' },
  perna:     { n: 'Perna de pouso', t: [2, 4, 1], m: 20, r: 560, cor: '#59636d' },
  motorFoguete: { n: 'Motor de foguete', t: [2, 2, 2], m: 100, r: 600, cor: '#59636d', mf: 32000, g: 1 },
  tanqueC:   { n: 'Tanque de combustível', t: [4, 4, 4], m: 60, r: 480, cor: '#f2f2ee', comb: 400, g: 1 },
  paraquedas: { n: 'Paraquedas',  t: [2, 1, 2], m: 18,  r: 500,  cor: '#e87a24', para: 1 },
  gancho:    { n: 'Gancho com cabo', t: [2, 1, 1], m: 14, r: 900, cor: '#e8c341', gancho: 1 },
  // madeira: leve, mas queima
  madeira:   { n: 'Bloco de madeira', t: [1, 1, 1], m: 9,   r: 190,  cor: '#b98549', mad: 1, g: 1 },
  prancha:   { n: 'Prancha de madeira', t: [4, 1, 4], m: 62, r: 420, cor: '#a8743c', mad: 1, g: 1 },
  // combustível, armas e bombeiro
  tqGas:     { n: 'Tanque de gasolina 80 L', t: [2, 2, 2], m: 14, r: 330, cor: '#d8402f', agua: 59, liq: 'gasolina', opaco: 1 },
  tqDie:     { n: 'Tanque de diesel 160 L', t: [2, 2, 3], m: 24, r: 420, cor: '#e8c341', agua: 134, liq: 'diesel', opaco: 1 },
  tanqueInf: { n: 'Tanque de gasolina 3.000 L', t: [4, 4, 6], m: 340, r: 900, cor: '#d8402f', agua: 2220, liq: 'gasolina' },
  metralhadora: { n: 'Metralhadora', t: [2, 2, 2], m: 70, r: 520, cor: '#59636d', arma: 'metr', cano: 1.3 },
  canhao:    { n: 'Canhão',       t: [4, 2, 4], m: 420, r: 1100, cor: '#6b7a4a', arma: 'canhao', cano: 2.6 },
  jato:      { n: "Canhão d'água", t: [2, 2, 2], m: 60, r: 520, cor: '#d8402f', arma: 'jato', cano: 1.1 },
  // força
  motorA:    { n: 'Motor leve',   t: [2, 2, 4], m: 110, r: 460,  cor: '#59636d', kw: 130, g: 1 },
  bateria:   { n: 'Bateria',      t: [2, 1, 2], m: 45,  r: 420,  cor: '#2f6fc8', kw: 90, bat: 6 },
  engP:      { n: 'Engrenagem 12 dentes', t: [2, 2, 1], m: 8,  r: 500, cor: '#e8c341', T: 12, g: 1 },
  engM:      { n: 'Engrenagem 24 dentes', t: [4, 4, 1], m: 24, r: 600, cor: '#c9d0d6', T: 24, g: 1 },
  engG:      { n: 'Engrenagem 36 dentes', t: [6, 6, 1], m: 45, r: 700, cor: '#e87a24', T: 36, g: 1 },
  eixo:      { n: 'Eixo',         t: [2, 2, 2], m: 14,  r: 600,  cor: '#aab4bd', eixo: 1, g: 1 },
  angular:   { n: 'Caixa angular 90°', t: [2, 2, 2], m: 22, r: 600, cor: '#59636d', ang: 1 },
  chaveA:    { n: 'Chave A',      t: [2, 1, 1], m: 3,   r: 300,  cor: '#d8402f', chave: 'A' },
  chaveB:    { n: 'Chave B',      t: [2, 1, 1], m: 3,   r: 300,  cor: '#2f6fc8', chave: 'B' },
  // carga pesada, carroça e trem (gran: quilos de grão a granel; dura: não fura; trilho: anda nos trilhos)
  rodaX:     { n: 'Roda dupla de carreta', t: [2, 3, 3], m: 190, r: 950, cor: '#d9dde0', roda: .6 },
  rodaC:     { n: 'Roda de carroça', t: [1, 4, 4], m: 38, r: 360, cor: '#8a5a30', roda: .8, dura: 1 },
  rodaF:     { n: 'Roda de trem',  t: [1, 2, 2], m: 380, r: 2600, cor: '#aab4bd', roda: .4, dura: 1, trilho: 1 },
  motorC:    { n: 'Motor de carreta', t: [4, 3, 4], m: 1250, r: 1500, cor: '#2f6fc8', kw: 450 },
  motorT:    { n: 'Motor de locomotiva', t: [4, 4, 6], m: 7000, r: 3000, cor: '#d8402f', kw: 1500 },
  cabTrem:   { n: 'Cabine de locomotiva', t: [6, 6, 4], m: 2600, r: 1e9, cor: '#d8402f', cab: 1 },
  vigaT:     { n: 'Viga de vagão', t: [4, 1, 6], m: 1400, r: 3200, cor: '#33383d' },
  caixote:   { n: 'Caixa de carroça 1,2 t', t: [4, 2, 6], m: 95, r: 380, cor: '#a8743c', gran: 1200, mad: 1 },
  varal:     { n: 'Varal de madeira', t: [2, 1, 5], m: 26, r: 420, cor: '#8a5a30', mad: 1 },
  graneleira: { n: 'Graneleira 14 t', t: [6, 4, 10], m: 950, r: 1500, cor: '#2f8f3e', gran: 14000 },
  graneleiraG: { n: 'Vagão graneleiro 40 t', t: [6, 6, 14], m: 4200, r: 3200, cor: '#b9532f', gran: 40000 },
  plataforma: { n: 'Plataforma de carga', t: [6, 1, 10], m: 460, r: 1700, cor: '#59636d', plano: 1 },
  rodaL:     { n: 'Roda monstro', t: [1, 6, 6], m: 90,  r: 520,  cor: '#e87a24', roda: 1.15 },
  // mecanismos (art: tipo de movimento; forca: limite do motor; curso: metros; areia: quilos que cabem) — peças novas sempre no fim, a rede usa a ordem
  dobra:     { n: 'Articulação sobe e desce', t: [2, 2, 2], m: 70, r: 1600, cor: '#e8c341', art: 'sobe', forca: 2.6e5, dura: 3e6, g: 1 },
  dobraL:    { n: 'Articulação vira de lado', t: [2, 2, 2], m: 70, r: 1600, cor: '#e8c341', art: 'lado', forca: 2.6e5, dura: 3e6, g: 1 },
  dobraP:    { n: 'Junta pequena sobe e desce', t: [1, 1, 1], m: 16, r: 900, cor: '#e8c341', art: 'sobe', forca: 3e4, dura: 4e5, g: 1 },
  dobraLP:   { n: 'Junta pequena vira de lado', t: [1, 1, 1], m: 16, r: 900, cor: '#e8c341', art: 'lado', forca: 3e4, dura: 4e5, g: 1 },
  giro:      { n: 'Base giratória', t: [4, 1, 4], m: 190, r: 1700, cor: '#59636d', art: 'giro', ax: 1, forca: 3e5, dura: 3e6 },
  pistao:    { n: 'Pistão que estica', t: [2, 2, 4], m: 90, r: 1500, cor: '#59636d', art: 'estica', curso: 1.44, forca: 2.4e5, dura: 4e6, g: 1 },
  mastro:    { n: 'Mastro elevador', t: [4, 7, 1], m: 160, r: 1500, cor: '#59636d', art: 'mastro', curso: 2.2, forca: 2.2e5, dura: 4e6 },
  guincho:   { n: 'Guincho com cabo', t: [2, 2, 2], m: 60, r: 1100, cor: '#d8402f', cabo: 12 },
  garraM:    { n: 'Garra', t: [2, 2, 2], m: 50, r: 1100, cor: '#c9d0d6', garra: 1, g: 1 },
  garfo:     { n: 'Garfo de empilhadeira', t: [4, 3, 3], m: 90, r: 1300, cor: '#33383d', garra: 1, garfo: 1 },
  concha:    { n: 'Concha para areia', t: [4, 3, 3], m: 140, r: 1300, cor: '#e8c341', areia: 600 },
  pe:        { n: 'Pé de borracha', t: [2, 1, 2], m: 14, r: 1200, cor: '#33383d', atrito: 1.5, g: 1 },
  estab:     { n: 'Estabilizador', t: [2, 1, 2], m: 30, r: 700, cor: '#2f6fc8', estab: 1 },
  esteira:   { n: 'Esteira de tanque', t: [2, 1, 14], m: 420, r: 2600, cor: '#4b5236', esteira: 1 },
  rodaE:     { n: 'Roda de esteira', t: [2, 2, 2], m: 120, r: 2200, cor: '#59636d', roda: .4, dura: 1 },
  cascoT:    { n: 'Casco de tanque', t: [6, 3, 16], m: 7800, r: 1e9, cor: '#5c6a3e', cab: 1, kw: 480 },
  torreM:    { n: 'Canhão de tanque', t: [4, 2, 5], m: 900, r: 2400, cor: '#5c6a3e', arma: 'canhao', cano: 3.6 },
};
PECAS0.cacamba.areia = 6000; PECAS0.pa.areia = 700;
export const CARGAS = {
  ibc:      { n: "Galão d'água de 1.000 L", m: 60, agua: 1000, t: [1.2, 1.16, 1], r: 520 },
  galao:    { n: "Galão d'água de 20 L", m: 1, agua: 20, t: [.3, .46, .3], r: 60 },
  peca:     { n: 'Caixote de peça', m: 130, t: [.95, .8, 1.15], r: 1e9 },
  caixa:    { n: 'Caixa de pedido', m: 60, t: [.8, .7, .8], r: 55, quebra: 1 },
  tamborG:  { n: 'Tambor de gasolina', m: 18, agua: 148, liq: 'gasolina', t: [.6, .9, .6], r: 330 },
  tamborD:  { n: 'Tambor de diesel', m: 18, agua: 168, liq: 'diesel', t: [.6, .9, .6], r: 330 },
  tamborE:  { n: 'Tambor de etanol', m: 18, agua: 158, liq: 'etanol', t: [.6, .9, .6], r: 330 },
  tamborO:  { n: 'Tambor de óleo', m: 18, agua: 180, liq: 'oleo', t: [.6, .9, .6], r: 330 },
  pregos:   { n: 'Tábua com pregos', m: 14, t: [2.4, .08, .34], r: 1e9 },
  dinamite: { n: 'Caixa de explosivos', m: 40, t: [.7, .5, .5], r: 420 },
  feno:     { n: 'Rolo de feno', m: 350, cil: [.6, 1.2], r: 1e9 },
  tora:     { n: 'Tora de madeira', m: 520, cil: [.28, 2.6], r: 1e9 },
  pedra:    { n: 'Pedra', m: 1500, pedra: .58, r: 1e9 },
  saco:     { n: 'Saco de 60 kg', m: 60, t: [.55, .28, .85], r: 1e9 },
  bag:      { n: 'Big bag de 1 t', m: 1000, t: [1, 1.1, 1], r: 1e9 },
  conteiner: { n: 'Contêiner de 8 t', m: 8000, t: [2.3, 2.3, 4], r: 1e9 },
  lixeira:  { n: 'Lixeira cheia', m: 40, solto: ['lixo', 110], t: [.8, 1, .7], r: 1e9 },
  tijolos:  { n: 'Palete de tijolos', m: 700, t: [1.1, .8, 1], r: 1e9 },
  concreto: { n: 'Bloco de concreto', m: 2400, t: [1.25, .8, 1], r: 1e9 },
};
export const FICHAS = {
  trator: { n: 'Trator', susp: 'normal', p: [
    ['cabTrator', -2, 1, -4], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['motor', -1, 1, -1 + 1],
    ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5],
    ['rodaM', 1, -2, 2, '#e8c341'], ['rodaM', -2, -2, 2, '#e8c341'], ['pa', -1, 0, 4], ['peso', -2, 1, -5], ['engate', -1, 0, -5]] },
  caminhao: { n: 'Caminhão', susp: 'normal', p: [
    ['cabine', -3, 1, 4], ['chassi', -2, 0, 4], ['chassi', -2, 0, 0], ['chassi', -2, 0, -4], ['chassi', -2, 0, -8],
    ['motorG', -2, 0, 8], ['rodaM', 2, -2, 5], ['rodaM', -3, -2, 5], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4],
    ['rodaM', 2, -2, -7], ['rodaM', -3, -2, -7], ['cacamba', -3, 1, -7], ['engate', -1, 0, -9], ['parachoque', -3, 0, 11]] },
  graneleiro: { n: 'Caminhão graneleiro', susp: 'carreta', p: [
    ['cabine', -3, 1, 6, '#2f6fc8'], ['chassi', -2, 0, 6], ['chassi', -2, 0, 2], ['chassi', -2, 0, -2], ['chassi', -2, 0, -6], ['chassi', -2, 0, -10], ['motorC', -2, 0, 10], ['rodaM', 2, -2, 7], ['rodaM', -3, -2, 7],
    ['rodaX', 2, -2, -3], ['rodaX', -4, -2, -3], ['rodaX', 2, -2, -7], ['rodaX', -4, -2, -7], ['graneleira', -3, 1, -8, '#2f6fc8'], ['engate', -1, 0, -11], ['parachoque', -3, 0, 14]] },
  cavalo: { n: 'Cavalo mecânico', susp: 'carreta', p: [
    ['cabine', -3, 1, 2, '#c8202a'], ['chassi', -2, 0, 2], ['chassi', -2, 0, -2], ['chassi', -2, 0, -6], ['motorC', -2, 0, 6], ['rodaM', 2, -2, 3], ['rodaM', -3, -2, 3], ['rodaX', 2, -2, -4], ['rodaX', -4, -2, -4], ['rodaX', 2, -2, -7], ['rodaX', -4, -2, -7], ['peso', -2, 1, -3], ['engate', -1, 0, -7], ['parachoque', -3, 0, 10]] },
  locomotiva: { n: 'Locomotiva', susp: 'carreta', trem: 1, p: [
    ['cabTrem', -3, 1, -4], ['vigaT', -2, 0, 4], ['vigaT', -2, 0, -2], ['vigaT', -2, 0, -8], ['motorT', -2, 1, 0], ['motorT', -2, 1, -10], ['rodaF', 2, -1, 7], ['rodaF', -3, -1, 7], ['rodaF', 2, -1, 4], ['rodaF', -3, -1, 4], ['rodaF', 2, -1, -5], ['rodaF', -3, -1, -5], ['rodaF', 2, -1, -8], ['rodaF', -3, -1, -8], ['parachoque', -3, 0, 10, '#e8c341'], ['engate', -1, 0, -9]] },
  carroca: { n: 'Carroça', susp: 'sem', reboque: true, p: [
    ['prancha', -2, 0, -4], ['prancha', -2, 0, 0], ['varal', -1, 0, 4], ['rodaC', 2, -2, -3], ['rodaC', -3, -2, -3], ['caixote', -2, 1, -4], ['engate', -1, 0, -5]] },
  reboqueP: { n: 'Reboque pequeno', susp: 'normal', reboque: true, p: [
    ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['longarina', -1, 0, 4], ['rodaP', 2, -1, -3], ['rodaP', -3, -1, -3], ['caixote', -2, 1, -4, '#c9d0d6'], ['engate', -1, 0, -5]] },
  carretaGran: { n: 'Carreta graneleira 14 t', susp: 'carreta', reboque: true, p: [
    ['chassi', -2, 0, -6], ['chassi', -2, 0, -2], ['chassi', -2, 0, 2], ['longarina', -1, 0, 6], ['rodaX', 2, -2, -6], ['rodaX', -4, -2, -6], ['rodaX', 2, -2, -3], ['rodaX', -4, -2, -3], ['rodaX', 2, -2, 0], ['rodaX', -4, -2, 0], ['graneleira', -3, 1, -5], ['engate', -1, 0, -7]] },
  carretaPlat: { n: 'Carreta plataforma', susp: 'carreta', reboque: true, p: [
    ['chassi', -2, 0, -6], ['chassi', -2, 0, -2], ['chassi', -2, 0, 2], ['longarina', -1, 0, 6], ['rodaX', 2, -2, -6], ['rodaX', -4, -2, -6], ['rodaX', 2, -2, -3], ['rodaX', -4, -2, -3], ['plataforma', -3, 1, -5], ['engate', -1, 0, -7]] },
  vagaoGran: { n: 'Vagão graneleiro 40 t', susp: 'carreta', reboque: true, trem: 1, p: [
    ['vigaT', -2, 0, -9], ['vigaT', -2, 0, -3], ['vigaT', -2, 0, 3], ['rodaF', 2, -1, 6], ['rodaF', -3, -1, 6], ['rodaF', 2, -1, 3], ['rodaF', -3, -1, 3], ['rodaF', 2, -1, -6], ['rodaF', -3, -1, -6], ['rodaF', 2, -1, -9], ['rodaF', -3, -1, -9], ['graneleiraG', -3, 1, -7], ['engate', -1, 0, -10]] },
  vagaoPlat: { n: 'Vagão plataforma', susp: 'carreta', reboque: true, trem: 1, p: [
    ['vigaT', -2, 0, -9], ['vigaT', -2, 0, -3], ['vigaT', -2, 0, 3], ['rodaF', 2, -1, 6], ['rodaF', -3, -1, 6], ['rodaF', 2, -1, 3], ['rodaF', -3, -1, 3], ['rodaF', 2, -1, -6], ['rodaF', -3, -1, -6], ['rodaF', 2, -1, -9], ['rodaF', -3, -1, -9], ['plataforma', -3, 1, -8], ['engate', -1, 0, -10]] },
  carretaTanque: { n: 'Carreta-tanque', susp: 'reforcado', reboque: true, p: [
    ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['longarina', -1, 0, 4], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4],
    ['rodaM', 2, -2, -1], ['rodaM', -3, -2, -1], ['tanque', -2, 1, -4]] },
  aviao: { n: 'Avião', susp: 'normal', p: [
    ['cockpit', -1, 0, -1], ['motorA', -1, 0, 3], ['helice', -1, 0, 7], ['fuselagem', -1, 0, -5], ['fuselagem', -1, 0, -9], ['cauda', -1, 0, -13],
    ['asa', 1, 0, -2], ['asa', -9, 0, -2], ['asaPonta', 9, 0, -2], ['asaPonta', -15, 0, -2], ['profundor', 1, 0, -13], ['profundor', -6, 0, -13], ['leme', -1, 2, -13],
    ['trem', 3, -4, -2], ['trem', -4, -4, -2], ['tremN', -1, -4, 4], ['paraquedas', -1, 2, -7]] },
  helicoptero: { n: 'Helicóptero', susp: 'normal', p: [
    ['cockpit', -1, 0, 1, '#e8c341'], ['fuselagem', -1, 0, -3, '#e8c341'], ['fuselagem', -1, 0, -7, '#e8c341'], ['cauda', -1, 0, -11, '#e8c341'], ['rotorCauda', 1, 0, -11],
    ['trelica', 1, 1, -2, null, 2], ['trelica', -5, 1, -2, null, 2], ['motorA', 3, 2, -3], ['motorA', -5, 2, -3], ['engP', 3, 4, -2, null, 1], ['engP', -5, 4, -2, null, 1],
    ['engG', -3, 4, -4, null, 1], ['rotor', -1, 5, -2], ['esqui', 1, -2, -5], ['esqui', -2, -2, -5], ['gancho', -1, -1, -1]], f: [[7, 4]] },
  foguete: { n: 'Nave foguete', susp: 'normal', p: [
    ['capsula', -2, 10, -2], ['tanqueC', -2, 6, -2, null, 1], ['tanqueC', -2, 2, -2, null, 1], ['motorFoguete', -1, 0, -1, null, 1], ['perna', 2, -1, -2], ['perna', -4, -1, -2], ['perna', 2, -1, 1], ['perna', -4, -1, 1], ['paraquedas', -1, 14, -1]] },
  drone: { n: 'Drone com fios', susp: 'normal', p: [
    ['receptor', -1, 1, -1], ['bateria', -1, 0, -1], ['trelica', 1, 0, -1, null, 2], ['trelica', -5, 0, -1, null, 2], ['trelica', 5, 0, -4], ['trelica', 5, 0, 0], ['trelica', -6, 0, -4], ['trelica', -6, 0, 0],
    ['rotorP', 4, 1, 2], ['rotorP', -6, 1, 2], ['rotorP', 4, 1, -4], ['rotorP', -6, 1, -4], ['esqui', 5, -3, -4], ['esqui', -6, -3, -4], ['chaveA', -1, 0, 1], ['gancho', -1, -1, 0]], f: [[1, 14], [14, 8], [14, 9], [8, 10], [9, 11]] },
  buggy: { n: 'Buggy de engrenagens', susp: 'normal', p: [
    ['cabTrator', -2, 3, -2, '#8a4fb0'], ['longarina', -1, 2, -10], ['longarina', -1, 2, -6], ['longarina', -1, 2, -2], ['longarina', -1, 2, 2],
    ['engM', -1, -2, -10, null, 2], ['engM', 0, -2, -10, null, 2], ['eixo', 1, -1, -9, null, 2], ['eixo', -3, -1, -9, null, 2], ['rodaL', 3, -3, -11], ['rodaL', -4, -3, -11],
    ['engP', -1, -1, -6, null, 2], ['engP', 0, -1, -6, null, 2], ['motorA', 1, -1, -5], ['motorA', -3, -1, -5],
    ['fuselagem', -1, 0, 3, '#8a4fb0'], ['eixo', 1, -1, 4, null, 2], ['eixo', -3, -1, 4, null, 2], ['rodaL', 3, -3, 2], ['rodaL', -4, -3, 2], ['aerofolio', -3, 3, -10]] },
  carretaGas: { n: 'Carreta de gasolina', susp: 'reforcado', reboque: true, p: [
    ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['longarina', -1, 0, 4], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4], ['rodaM', 2, -2, -1], ['rodaM', -3, -2, -1], ['tanqueInf', -2, 1, -4]] },
  blindado: { n: 'Blindado', susp: 'reforcado', p: [
    ['cabine', -3, 1, 3, '#6b7a4a'], ['chassi', -2, 0, 4], ['chassi', -2, 0, 0], ['chassi', -2, 0, -4], ['chassi', -2, 0, -8], ['motorG', -2, 0, 8, '#6b7a4a'], ['rodaM', 2, -2, 5], ['rodaM', -3, -2, 5], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4], ['rodaM', 2, -2, -7], ['rodaM', -3, -2, -7],
    ['parachoque', -3, 0, 11, '#59636d'], ['peso', -2, 1, 2], ['chassi', -2, 1, -2, '#6b7a4a'], ['chassi', -2, 2, -2, '#6b7a4a'], ['chassi', -2, 3, -2, '#6b7a4a'], ['chassi', -2, 4, -2, '#6b7a4a'], ['canhao', -2, 5, -2], ['chassi', -2, 1, -6, '#6b7a4a'], ['tqDie', -1, 2, -6], ['metralhadora', 1, 6, 4], ['engate', -1, 0, -9]], f: [[20, 5]] },
  bombeiro: { n: 'Caminhão de bombeiro', susp: 'reforcado', p: [
    ['cabine', -3, 1, 4], ['chassi', -2, 0, 4], ['chassi', -2, 0, 0], ['chassi', -2, 0, -4], ['chassi', -2, 0, -8], ['motorG', -2, 0, 8], ['rodaM', 2, -2, 5], ['rodaM', -3, -2, 5], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4], ['rodaM', 2, -2, -7], ['rodaM', -3, -2, -7],
    ['parachoque', -3, 0, 11], ['tanque', -2, 1, -5, '#d8402f'], ['jato', -1, 5, 0 - 3], ['engate', -1, 0, -9]] },
  guindaste: { n: 'Guindaste', susp: 'carreta', p: [
    ['cabine', -3, 1, 4, '#e8c341'], ['chassi', -2, 0, 4], ['chassi', -2, 0, 0], ['chassi', -2, 0, -4], ['chassi', -2, 0, -8], ['motorG', -2, 0, 8, '#e8c341'], ['rodaM', 2, -2, 5], ['rodaM', -3, -2, 5], ['rodaX', 2, -2, -4], ['rodaX', -4, -2, -4], ['rodaX', 2, -2, -8], ['rodaX', -4, -2, -8], ['parachoque', -3, 0, 11, '#33383d'], ['peso', -2, 1, 3], ['peso', -2, 3, 3],
    ['giro', -2, 1, -2], ['cubo', -1, 2, -1, '#e8c341'], ['cubo', -1, 4, -1, '#e8c341'], ['dobra', -1, 6, -1, null, 3], ['vigaL', -1, 6, -9, '#e8c341'], ['vigaL', 0, 6, -9, '#e8c341'], ['pistao', -1, 6, -13, null, 3], ['guincho', -1, 6, -15]],
    a: [[15, 0, -170, 170, 1, 0, 0], [18, 0, -20, 65, 1, 0, 1], [21, 0, 0, 100, 2, 0, 2]], c: { 0: 'Girar', 1: 'Lança', 2: 'Esticar' }, q: [['Guardar tudo', 0, [[92, 5, 1], [2, 0, 1], [0, 50, 0], [1, 25, 0]]]] },
  lixo: { n: 'Caminhão de lixo', susp: 'reforcado', p: [
    ['cabine', -3, 1, 4, '#2f8f3e'], ['chassi', -2, 0, 4], ['chassi', -2, 0, 0], ['chassi', -2, 0, -4], ['chassi', -2, 0, -8], ['motorG', -2, 0, 8, '#2f8f3e'], ['rodaM', 2, -2, 5], ['rodaM', -3, -2, 5], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4], ['rodaM', 2, -2, -7], ['rodaM', -3, -2, -7], ['cacamba', -3, 1, -7, '#2f8f3e'], ['parachoque', -3, 0, 11],
    ['cubo', -1, 0, -10], ['cubo', -1, 2, -10], ['dobra', -1, 4, -10, null, 3], ['cubo', -1, 4, -12, '#e8c341'], ['tubo', -1, 0, -12, '#e8c341', 4], ['tubo', 0, 0, -12, '#e8c341', 4], ['garraM', -1, 0, -14, null, 3]],
    a: [[16, 1, 0, 150, 2, 0, 0]], c: { 0: 'Braço' }, q: [['Recolher lixo', 0, [[91, 1, 0], [0, 100, 0], [90, 15, 0], [0, 0, 0], [91, 0, 0]]]] },
  empilhadeira: { n: 'Empilhadeira', susp: 'sem', p: [
    ['cabTrator', -2, 1, -3, '#e87a24'], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['motorA', -1, 1, 0], ['rodaP', 2, -1, -4], ['rodaP', -3, -1, -4], ['rodaP', 2, -1, 2], ['rodaP', -3, -1, 2], ['peso', -2, 0, -5], ['cubo', -1, 2, -5, '#33383d'], ['mastro', -2, 0, 4], ['garfo', -2, -1, 5]],
    a: [[10, 0, 0, 100, 2, 0, 0]], c: { 0: 'Garfo' } },
  escavadeira: { n: 'Escavadeira', susp: 'carreta', p: [
    ['cabTrator', -2, 1, -5, '#e8c341'], ['chassi', -2, 0, -8], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['motorG', -2, 1, -8, '#e8c341'], ['rodaM', 2, -2, -7], ['rodaM', -3, -2, -7], ['rodaM', 2, -2, 0], ['rodaM', -3, -2, 0], ['peso', -2, 0, -9], ['peso', -2, 2, -9],
    ['giro', -2, 1, 0], ['cubo', -1, 2, 1, '#e8c341'], ['dobra', -1, 2, 3], ['tubo', -1, 3, 5, '#e8c341'], ['tubo', 0, 3, 5, '#e8c341'], ['dobra', -1, 2, 9], ['tubo', -1, 3, 11, '#e8c341'], ['tubo', 0, 3, 11, '#e8c341'], ['dobraP', -1, 3, 15], ['dobraP', 0, 3, 15], ['concha', -2, 1, 16], ['peso', -2, 2, 0]],
    a: [[11, 0, -170, 170, 1, 0, 0], [13, 0, -30, 60, 1, 0, 1], [16, 0, -90, 40, 1, 0, 2], [19, 0, -90, 90, 2, 0, 3], [20, 0, -90, 90, 2, 0, 3]], c: { 0: 'Girar', 1: 'Lança', 2: 'Braço', 3: 'Concha' } },
  aranha: { n: 'Aranha gigante', susp: 'normal', p: [
    ['chassi', -2, 3, -4, '#33383d'], ['chassi', -2, 3, 0, '#33383d'], ['receptor', -1, 4, 0, '#d8402f'], ['estab', -1, 4, -2], ['bateria', -1, 4, 2], ['dobraLP', 2, 3, -4, null, 2], ['dobraP', 3, 3, -4, null, 2], ['tuboC', 4, 3, -4, '#8a4fb0', 2], ['tubo', 5, -1, -4, '#8a4fb0', 4], ['pe', 5, -2, -4, null, 0], ['dobraLP', -3, 3, -4, null, 5], ['dobraP', -4, 3, -4, null, 5], ['tuboC', -6, 3, -4, '#8a4fb0', 5], ['tubo', -6, -1, -4, '#8a4fb0', 4], ['pe', -7, -2, -4, null, 0], ['dobraLP', 2, 3, -1, null, 2], ['dobraP', 3, 3, -1, null, 2], ['tuboC', 4, 3, -1, '#8a4fb0', 2], ['tubo', 5, -1, -1, '#8a4fb0', 4], ['pe', 5, -2, -1, null, 0], ['dobraLP', -3, 3, -1, null, 5], ['dobraP', -4, 3, -1, null, 5], ['tuboC', -6, 3, -1, '#8a4fb0', 5], ['tubo', -6, -1, -1, '#8a4fb0', 4], ['pe', -7, -2, -1, null, 0], ['dobraLP', 2, 3, 3, null, 2], ['dobraP', 3, 3, 3, null, 2], ['tuboC', 4, 3, 3, '#8a4fb0', 2], ['tubo', 5, -1, 3, '#8a4fb0', 4], ['pe', 5, -2, 3, null, 0], ['dobraLP', -3, 3, 3, null, 5], ['dobraP', -4, 3, 3, null, 5], ['tuboC', -6, 3, 3, '#8a4fb0', 5], ['tubo', -6, -1, 3, '#8a4fb0', 4], ['pe', -7, -2, 3, null, 0]],
    a: [[5, 2, -26, 26, 3, 0, 0], [6, 2, -4, 24, 3, 1, 2], [10, 2, -26, 26, 3, 2, 1], [11, 2, -4, 24, 3, 3, 2], [15, 2, -26, 26, 3, 2, 1], [16, 2, -4, 24, 3, 3, 2], [20, 2, -26, 26, 3, 0, 0], [21, 2, -4, 24, 3, 1, 2], [25, 2, -26, 26, 3, 0, 0], [26, 2, -4, 24, 3, 1, 2], [30, 2, -26, 26, 3, 2, 1], [31, 2, -4, 24, 3, 3, 2]], c: { 0: 'Patas 1', 1: 'Patas 2', 2: 'Joelhos' } },
  robo: { n: 'Robô que anda', susp: 'normal', p: [
    ['receptor', -1, 11, -1, '#c9d0d6'], ['estab', -1, 10, -1], ['cubo', -1, 8, -1, '#c9d0d6'], ['placa', -2, 7, -1, '#33383d'], ['farol', -1, 11, 1], ['farol', 0, 11, 1], ['estab', -1, 9, -3], ['dobraP', 1, 6, 0, null, 4], ['tuboC', 1, 4, 0, '#c9d0d6', 4], ['dobraP', 1, 3, 0, null, 4], ['tuboC', 1, 1, 0, '#c9d0d6', 4], ['pe', 1, 0, 0], ['tuboC', 1, 9, 0, '#33383d', 2], ['bloco', 3, 9, 0, '#33383d'], ['dobraP', 3, 8, 0, null, 4], ['tuboC', 3, 6, 0, '#c9d0d6', 4], ['dobraP', 3, 5, 0, null, 4], ['tuboC', 3, 3, 0, '#c9d0d6', 4], ['dobraP', -2, 6, 0, null, 4], ['tuboC', -2, 4, 0, '#c9d0d6', 4], ['dobraP', -2, 3, 0, null, 4], ['tuboC', -2, 1, 0, '#c9d0d6', 4], ['pe', -3, 0, 0], ['tuboC', -3, 9, 0, '#33383d', 2], ['bloco', -4, 9, 0, '#33383d'], ['dobraP', -4, 8, 0, null, 4], ['tuboC', -4, 6, 0, '#c9d0d6', 4], ['dobraP', -4, 5, 0, null, 4], ['tuboC', -4, 3, 0, '#c9d0d6', 4]],
    a: [[7, 2, -22, 24, 3, 0, 0], [9, 2, -60, 0, 3, 3, 2], [14, 2, -26, 26, 3, 2, 3], [16, 1, 0, 100, 3, 0, 4], [18, 2, -22, 24, 3, 2, 1], [20, 2, -60, 0, 3, 1, 2], [25, 2, -26, 26, 3, 0, 3], [27, 1, 0, 100, 3, 0, 4]], c: { 0: 'Perna 1', 1: 'Perna 2', 2: 'Joelhos', 3: 'Braços', 4: 'Cotovelos' }, q: [['Dar tchau', 0, [[4, 100, 0], [4, 40, 0], [4, 100, 0], [4, 40, 0], [4, 0, 0]]]] },
  tanqueG: { n: 'Tanque de guerra', susp: 'reforcado', mil: 1, p: [
    ['cascoT', -3, -1, -8], ['torreM', -2, 2, -3], ['esteira', 3, 0, -7], ['esteira', -5, 0, -7], ['rodaE', 3, -2, -7], ['rodaE', -5, -2, -7], ['rodaE', 3, -2, -4], ['rodaE', -5, -2, -4], ['rodaE', 3, -2, -1], ['rodaE', -5, -2, -1], ['rodaE', 3, -2, 2], ['rodaE', -5, -2, 2], ['rodaE', 3, -2, 5], ['rodaE', -5, -2, 5], ['engate', -1, 0, -9]] },
  jipeM: { n: 'Jipe militar', susp: 'reforcado', mil: 1, p: [
    ['cabTrator', -2, 1, -1, '#6b7a4a'], ['chassi', -2, 0, -6], ['chassi', -2, 0, -2], ['chassi', -2, 0, 2], ['motorA', -1, 1, 2, '#6b7a4a'], ['placa', -2, 1, -4, '#6b7a4a'], ['cubo', -1, 2, -4, '#6b7a4a'], ['metralhadora', -1, 4, -4], ['rodaM', 2, -2, -5], ['rodaM', -3, -2, -5], ['rodaM', 2, -2, 3], ['rodaM', -3, -2, 3], ['parachoque', -3, 0, 6, '#33383d'], ['paralama', 2, 1, 3, '#6b7a4a'], ['paralama', -3, 1, 3, '#6b7a4a'], ['engate', -1, 0, -7]] },
  carretaCacamba: { n: 'Carreta basculante', susp: 'reforcado', reboque: true, p: [
    ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['longarina', -1, 0, 4], ['rodaM', 2, -2, -4], ['rodaM', -3, -2, -4],
    ['rodaM', 2, -2, -1], ['rodaM', -3, -2, -1], ['cacamba', -3, 1, -5]] },
};
Object.assign(PECAS0, AV.NOVAS); export { AV };
/* sob medida: 'molde~L-A-C-R-P' = largura, altura, comprimento (casas), redonda 0 a 100, ponta fina 0 a 90 */
Object.assign(PECAS0, {
  molde:     { n: 'Aço sob medida', t: [2, 2, 2], m: 128, r: 1000, cor: '#8d979f', g: 1, mold: 16 },
  moldeM:    { n: 'Madeira sob medida', t: [2, 2, 2], m: 48, r: 260, cor: '#a8743c', g: 1, mold: 6, mad: 1 },
  moldeB:    { n: 'Borracha sob medida', t: [2, 2, 2], m: 72, r: 1400, cor: '#2b2f33', g: 1, mold: 9, atrito: 1.5 },
  moldeV:    { n: 'Vidro sob medida', t: [4, 4, 1], m: 32, r: 60, cor: '#a8dcf0', g: 1, mold: 2, vid: 1 },
  moldeC:    { n: 'Cilindro sob medida', t: [2, 2, 4], m: 192, r: 1000, cor: '#c9d0d6', g: 1, mold: 12 },
  rotP:      { n: 'Peça que gira sem parar', t: [2, 2, 2], m: 80, r: 1600, cor: '#e87a24', art: 'gira9', forca: 6e4, dura: 3e6, g: 1 },
  roloC:     { n: 'Rolo compactador', t: [6, 4, 4], m: 2600, r: 2600, cor: '#c9a227', roda: .8, dura: 1 },
}); PECAS0.vidro.vid = 1; PECAS0.vidro.r = 60;
/* ---------- tamanhos: 'motor*150' (em %) e 'barraF@12' (comprimento em casas de 40 cm) ---------- */
export const TAMS = [50, 75, 100, 150, 200, 300], NTAM = { 50: 'mini', 75: 'pequeno', 150: 'grande', 200: 'gigante', 300: 'colossal' };
export const temEscala = P => !(P.T || P.trem || P.acao || P.arma || P.trilho || P.fixoT || P.bar || P.mold);
function moldada(k) { const m = /^(molde[MBVC]?)~(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,3})-(\d{1,2})$/.exec(k); if (!m) return undefined; const P = PECAS0[m[1]], t = [+m[2], +m[3], +m[4]], R = +m[5], A = +m[6]; if (t.some(v => v < 1 || v > 24) || R > 100 || A > 90) return undefined; const vol = t[0] * t[1] * t[2], min = Math.min(...t); return { ...P, base: m[1], t, R, A, n: `${P.n} ${t.map(v => (v * .4).toFixed(1).replace('.', ',')).join(' × ')} m`, m: Math.max(1, Math.round(vol * P.mold * (1 - R / 100 * .45) * (1 - A / 100 * .5))), r: Math.round(P.r * Math.max(.5, Math.min(3, (min / 2) ** .5))) }; }
function feito(k) { if (k.includes('~')) return moldada(k); const m = /^([A-Za-z]\w*)([*@])(\d{1,3})$/.exec(k); if (!m || !Object.hasOwn(PECAS0, m[1])) return undefined; const P = PECAS0[m[1]], n = +m[3]; if (m[2] === '@') { if (!P.bar || n < 1 || n > 30) return undefined; const z = n / P.t[2]; return { ...P, base: m[1], n: `${P.n} ${(n * .4).toFixed(1).replace('.', ',')} m`, t: [P.t[0], P.t[1], n], m: Math.max(1, Math.round(P.m * z)), r: P.r }; }
  if (!temEscala(P) || !TAMS.includes(n) || n === 100) return undefined; const t = P.t.map(v => Math.max(1, Math.round(v * n / 100))); if (P.roda) t[2] = t[1]; const rz = t.map((v, i) => v / P.t[i]), vol = rz[0] * rz[1] * rz[2], q = { ...P, base: m[1], esc: n, n: `${P.n} ${NTAM[n]}`, t, rz, m: Math.max(1, Math.round(P.m * vol)), r: P.r > 1e8 ? P.r : Math.round(P.r * Math.max(.4, Math.min(4, vol ** .6))) };
  for (const c of ['agua', 'gran', 'comb', 'areia', 'kw', 'nav', 'empuxo', 'mf', 'las', 'forca', 'dura', 'ded', 'ergue', 'pot', 'solto']) if (typeof P[c] === 'number') q[c] = +(P[c] * vol).toFixed(3); if (P.S) q.S = P.S * rz[0] * rz[2]; if (P.D) q.D = P.D * Math.max(rz[0], rz[1]); if (P.roda) q.roda = P.roda * rz[1]; if (P.curso) q.curso = P.curso * rz[2]; if (P.lim) q.lim = P.lim * rz[0] * rz[2]; return q; }
const FEITO = new Map(); export const temP = k => typeof k === 'string' && (Object.hasOwn(PECAS0, k) || !!PECAS[k]);
export const PECAS = new Proxy(PECAS0, { get(t, k) { if (typeof k !== 'string') return t[k]; if (Object.hasOwn(t, k)) return t[k]; if (!FEITO.has(k)) { if (FEITO.size > 4000) FEITO.clear(); FEITO.set(k, feito(k)); } return FEITO.get(k); } });
export const baseP = k => (PECAS[k] && PECAS[k].base) || k;
Object.assign(FICHAS, {
  lancha: { n: 'Lancha', susp: 'normal', p: [
    ['cabBarco', -2, 2, 0, '#2f6fc8'], ['casco', -3, 0, -4], ['casco', -3, 0, 0], ['cascoP', -3, 0, 4], ['motorPopa', -1, -1, -6], ['banco', -3, 2, -3], ['banco', 1, 2, -3], ['farol', -1, 2, 5], ['farol', 0, 2, 5]] },
  veleiro: { n: 'Veleiro', susp: 'normal', p: [
    ['cabBarco', -2, 2, -4, '#d8402f'], ['casco', -3, 0, -4], ['casco', -3, 0, 0], ['cascoP', -3, 0, 4], ['quilha', -1, -2, -3], ['quilha', 0, -2, -3], ['vela', 0, 2, 0], ['lemeN', -1, -1, -6], ['lemeN', 0, -1, -6]] },
  submarino: { n: 'Submarino amarelo', susp: 'normal', p: [
    ['cabSub', -2, 0, 0], ['cascoS', -2, 0, -6], ['pontaS', -2, 0, 6], ['pontaS', -2, 0, -9, null, 3], ['lastro', -2, -2, -1], ['bateriaG', -2, -1, -5], ['heliceN', -1, 1, -10], ['lemeN', -2, 4, -9], ['lemeN', 1, 4, -9], ['perisc', 0, 4, 4], ['garraD', -1, -2, 3, '#d8402f', 0, 4]], f: [[5, 6]] },
  monstro: { n: 'Carro monstro', susp: 'monstro', p: [
    ['cabine', -3, 2, -1, '#8a4fb0'], ['chassi', -2, 1, -10], ['chassi', -2, 1, -6], ['chassi', -2, 1, -2], ['chassi', -2, 1, 2], ['chassi', -2, 1, 6], ['motorX', -2, 2, 3, '#e87a24'], ['radiador', -2, 2, 7],
    ['rodaMM', 2, -4, 3, '#e87a24', 0, 3], ['rodaMM', -5, -4, 3, '#e87a24', 0, 3], ['rodaMM', 2, -4, -11, '#e87a24', 0, 3, 3], ['rodaMM', -5, -4, -11, '#e87a24', 0, 3, 3], ['caixaD', -1, 0, 2, null, 0, 2], ['difer', -1, -1, -8], ['nitro', -1, 2, -6], ['nitro', 0, 2, -6], ['teto', -3, 7, -2, '#8a4fb0']] },
  corrida: { n: 'Carro de corrida', susp: 'corrida', p: [
    ['cockpit', -1, 1, -1, '#d8402f'], ['chassi', -2, 0, -8], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['chassi', -2, 0, 4], ['motorV8', -1, 1, -5, '#33383d'], ['nariz', -3, 0, 8, '#d8402f'], ['turbo', -2, 1, -3], ['turbo', 1, 1, -3], ['radiador', -2, 1, 3], ['bloco', -2, 1, -7, '#33383d'], ['bloco', 1, 1, -7, '#33383d'], ['aerofolio', -3, 2, -8, '#d8402f'], ['difusor', -3, 0, -11], ['caixaD', -1, -1, 5, null, 0, 1],
    ['rodaMt', 2, -2, 4, '#c9d0d6', 0, 12], ['rodaMt', -4, -2, 4, '#c9d0d6', 0, 12], ['rodaMt', 2, -2, -7, '#c9d0d6', 0, 12], ['rodaMt', -4, -2, -7, '#c9d0d6', 0, 12]] },
  moto: { n: 'Moto', susp: 'normal', p: [
    ['selim', -1, 2, -3], ['ferro8', 1, 1, -5, '#d8402f'], ['ferro8', -2, 1, -5, '#d8402f'], ['ferro4', 1, 1, 3, '#d8402f'], ['ferro4', -2, 1, 3, '#d8402f'], ['motorA', -1, 0, -2, '#59636d'], ['girosc', -1, 2, 0], ['rodaMt', -1, -1, 3, '#c9d0d6', 0, 20], ['rodaMt', -1, -1, -7, '#c9d0d6', 0, 20], ['farol', -1, 4, 0], ['farol', 0, 4, 0]] },
  monociclo: { n: 'Monociclo a motor', susp: 'sem', p: [
    ['selim', -1, 6, 0], ['girosc', -1, 4, 0], ['ferro4', 1, 1, 0, '#e8c341', 1], ['ferro4', -2, 1, 0, '#e8c341', 1], ['bateria', -1, 4, 2], ['rodaMt', -1, -1, -1, '#e8c341', 0, 20]], f: [[4, 5]] },
  gaiola: { n: 'Carro de ferro com portas', susp: 'normal', p: [
    ['cabTrator', -2, 1, -2, '#59636d'], ['chassi', -2, 0, -8], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['chassi', -2, 0, 4], ['motorA', -1, 1, 4], ['capo', -2, 3, 4], ['ferro8', -3, 0, -4], ['ferro8', 2, 0, -4],
    ['ferro8', -3, 6, -4], ['ferro8', 2, 6, -4], ['ferro4', -3, 1, -4, null, 1], ['ferro4', 2, 1, -4, null, 1], ['ferro1', -3, 5, -4], ['ferro1', 2, 5, -4], ['ferro4', -3, 1, 3, null, 1], ['ferro4', 2, 1, 3, null, 1], ['ferro1', -3, 5, 3], ['ferro1', 2, 5, 3], ['portaD', 2, 1, -1, '#d8402f', 0, 2], ['portaD', -3, 1, -1, '#d8402f', 0, 2], ['chapaG', -2, 6, -4, '#d8402f'], ['chapaG', -2, 6, 0, '#d8402f'],
    ['rodaMt', 2, -2, 4, null, 0, 1], ['rodaMt', -4, -2, 4, null, 0, 1], ['rodaMt', 2, -2, -8, null, 0, 1], ['rodaMt', -4, -2, -8, null, 0, 1], ['volante', -1, 2, 3]] },
  catapulta: { n: 'Catapulta', susp: 'reforcado', p: [
    ['cabTrator', -2, 2, 5], ['chassi', -2, 1, 0], ['chassi', -2, 1, 4], ['chassi', -2, 1, 8], ['motorA', -1, -1, 8], ['peso', -2, 2, 10],
    ['bracoC', -1, 1, -2, null, 3, 6], ['ferro8', -1, 1, -10], ['ferro8', 0, 1, -10], ['garraD', -1, -1, -10, '#e8c341', 4, 5], ['rodaG', 2, -2, 6], ['rodaG', -3, -2, 6], ['rodaG', 2, -2, -1], ['rodaG', -3, -2, -1]] },
  garrao: { n: 'Braço com garra de dedos', susp: 'carreta', p: [
    ['cabine', -3, 1, 6, '#e8c341'], ['chassi', -2, 0, 6], ['chassi', -2, 0, 2], ['chassi', -2, 0, -2], ['chassi', -2, 0, -6], ['chassi', -2, 0, -10], ['motorA', -1, 1, 2], ['giro', -2, 1, -6], ['cubo', -1, 2, -5, '#e8c341'], ['cubo', -1, 4, -5, '#e8c341'], ['dobra', -1, 6, -5, null, 3], ['ferro8', -1, 6, -13], ['ferro8', 0, 6, -13], ['dobra', -1, 6, -15, null, 4], ['garraD', -1, 4, -15, null, 4, 6],
    ['rodaG', 2, -4, 5], ['rodaG', -3, -4, 5], ['rodaG', 2, -4, -5], ['rodaG', -3, -4, -5], ['rodaG', 2, -4, -10], ['rodaG', -3, -4, -10], ['vigaT', -2, -1, -1]], c: { 0: 'Girar', 1: 'Braço', 2: 'Punho' }, a: [[7, 0, -170, 170, 2, 0, 0], [10, 0, -40, 60, 2, 0, 1], [13, 0, -60, 60, 2, 0, 2]] },
  molao: { n: 'Pula-pula de molas', susp: 'normal', p: [
    ['cabTrator', -2, 6, -2, '#e87a24'], ['chassi', -2, 5, -4], ['chassi', -2, 5, 0], ['girosc', -1, 6, 2], ['lancador', -1, 1, -1, '#2f6fc8', 4, 7], ['pe', -1, 0, -1],
    ['cubo', -3, 3, -4, '#e8c341'], ['mola', -3, 1, -4, null, 4, 5], ['pe', -3, 0, -4], ['cubo', -3, 3, 2, '#e8c341'], ['mola', -3, 1, 2, null, 4, 5], ['pe', -3, 0, 2], ['cubo', 1, 3, -4, '#e8c341'], ['mola', 1, 1, -4, null, 4, 5], ['pe', 1, 0, -4], ['cubo', 1, 3, 2, '#e8c341'], ['mola', 1, 1, 2, null, 4, 5], ['pe', 1, 0, 2]] },
});
Object.assign(FICHAS, {
  balao: { n: 'Balão de ar quente', susp: 'normal', p: [
    ['cestaB', -2, 0, -2], ['queimador', -1, 3, -1], ['barraF@5', -2, 3, -2, '#8d979f', 1], ['barraF@5', 1, 3, -2, '#8d979f', 1], ['barraF@5', -2, 3, 1, '#8d979f', 1], ['barraF@5', 1, 3, 1, '#8d979f', 1], ['balaoQ', -5, 8, -5, '#d8402f'], ['sacoA', 2, 0, -1], ['sacoA', 2, 0, 0], ['sacoA', -3, 0, -1], ['sacoA', -3, 0, 0], ['ventoinha', -1, 0, 2], ['ancora', -1, 0, -4]] },
  vapor: { n: 'Balão a vapor', susp: 'normal', p: [
    ['cestaB', -2, 0, -1], ['barraF@4', -2, 3, -1, '#8d979f', 1], ['barraF@4', 1, 3, -1, '#8d979f', 1], ['barraF@4', -2, 3, 2, '#8d979f', 1], ['barraF@4', 1, 3, 2, '#8d979f', 1], ['caldeira', -1, 0, -4], ['balaoQ', -5, 7, -5, '#2f6fc8'], ['balaoP', 5, 9, -3, '#e87a24'], ['balaoP', -11, 9, -3, '#e87a24'], ['ancora', -1, 0, 3], ['sacoA', 2, 0, 0], ['sacoA', -3, 0, 0], ['sacoA', 2, 0, 1], ['sacoA', -3, 0, 1]] },
  zepelim: { n: 'Zepelim', susp: 'normal', p: [
    ['cabine', -3, 0, 2, '#d8402f'], ['chassi', -2, 4, -10], ['chassi', -2, 4, -6], ['chassi', -2, 4, -2], ['zepM', -4, 5, -8], ['zepM', -4, 5, 0], ['zepP', -4, 5, 8], ['zepP', -4, 5, -16, null, 3], ['motorA', -1, 2, -4], ['barraF@5', 2, 4, -6, null, 2], ['barraF@5', -7, 4, -6, null, 2], ['helice', 6, 3, -5, null, 3], ['helice', -8, 3, -5, null, 3], ['ancora', -1, 3, -10], ['sacoA', -3, 4, -9], ['sacoA', 2, 4, -9], ['sacoA', -3, 4, -8], ['sacoA', 2, 4, -8]], f: [[8, 11], [8, 12]] },
  gaiola2: { n: 'Kart de gabinete', susp: 'normal', p: [
    ['selim', -1, 1, -4], ['chassi', -2, 0, -9], ['chassi', -2, 0, -5], ['chassi', -2, 0, -1], ['motorA', -1, 1, -9], ['gabinete', -2, 1, -1], ['volante', -1, 4, -1], ['dobraL', -1, 0, 3], ['barraG@10', -5, 0, 5, '#e8c341', 2], ['rodaMt', 5, -1, 4, '#c9d0d6', 0, 1], ['rodaMt', -7, -1, 4, '#c9d0d6', 0, 1], ['rodaMt', 2, -1, -9, '#c9d0d6', 0, 1], ['rodaMt', -4, -1, -9, '#c9d0d6', 0, 1], ['farol', -4, 2, 6], ['farol', 3, 2, 6]], f: [[6, 7]], a: [[7, 0, -38, 38, 3, 0, 0]] },
});
Object.assign(FICHAS, {
  cortador: { n: 'Cortador de grama', susp: 'normal', p: [['cabTrator', -2, 1, -1, '#2f8f3e'], ['chassi', -2, 0, -6], ['chassi', -2, 0, -2], ['chassi', -2, 0, 2], ['motor', -1, 1, 2], ['rodaM', 2, -2, -5, '#e8c341'], ['rodaM', -3, -2, -5, '#e8c341'], ['rodaM', 2, -2, 3, '#e8c341'], ['rodaM', -3, -2, 3, '#e8c341'], ['parachoque', -3, 0, 6, '#2f8f3e'], ['rocadeira', -3, -1, 6], ['peso', -2, 1, -6], ['engate', -1, 0, -7]] },
  lenhador: { n: 'Trator lenhador', susp: 'reforcado', p: [['cabTrator', -2, 1, -4, '#e87a24'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['motorA', -1, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 2, '#e8c341'], ['rodaM', -2, -2, 2, '#e8c341'], ['longarina', -1, 0, 4], ['serraC', -2, -1, 5], ['serraC', 1, -1, 5], ['peso', -2, 1, 4], ['engate', -1, 0, -5]] },
});
Object.assign(FICHAS, {
  agArar: { n: 'Trator com arado', susp: 'reforcado', ag: 1, p: [['cabTrator', -2, 1, -4, '#d8402f'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['longarina', -1, 0, -8], ['motorG', -2, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 1, '#e8c341'], ['rodaM', -2, -2, 1, '#e8c341'], ['peso', -2, 0, 4], ['arado', -6, 0, -12]] },
  agPlantar: { n: 'Trator com plantadeira', susp: 'reforcado', ag: 1, p: [['cabTrator', -2, 1, -4, '#2f8f3e'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['longarina', -1, 0, -8], ['motorG', -2, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 1, '#e8c341'], ['rodaM', -2, -2, 1, '#e8c341'], ['peso', -2, 0, 4], ['plantad', -6, 0, -11]] },
  agPulv: { n: 'Pulverizador', susp: 'reforcado', ag: 1, p: [['cabine', -3, 1, 4, '#e8c341'], ['chassi', -2, 0, 4], ['chassi', -2, 0, 0], ['chassi', -2, 0, -4], ['motorG', -2, 0, 8], ['rodaM', 2, -2, 6], ['rodaM', -3, -2, 6], ['rodaM', 2, -2, -2], ['rodaM', -3, -2, -2], ['tanque', -2, 1, -3], ['barraP', -8, 0, -6]] },
  agValeta: { n: 'Trator de valetas', susp: 'reforcado', ag: 1, p: [['cabTrator', -2, 1, -4, '#e87a24'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['longarina', -1, 0, -8], ['motorG', -2, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 1, '#e8c341'], ['rodaM', -2, -2, 1, '#e8c341'], ['valetad', -1, 0, -11], ['nivelad', -5, -1, 4]] },
  agTaipa: { n: 'Trator de barreiras', susp: 'reforcado', ag: 1, p: [['cabTrator', -2, 1, -4, '#8a5e3c'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['longarina', -1, 0, -8], ['motorG', -2, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 1, '#e8c341'], ['rodaM', -2, -2, 1, '#e8c341'], ['peso', -2, 0, 4], ['taipad', -2, 0, -11]] },
  agFardo: { n: 'Trator enfardador', susp: 'reforcado', ag: 1, p: [['cabTrator', -2, 1, -4, '#2f6fc8'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['longarina', -1, 0, -8], ['motorG', -2, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 1, '#e8c341'], ['rodaM', -2, -2, 1, '#e8c341'], ['peso', -2, 0, 4], ['peso', -2, 0, 5], ['enfard', -3, 0, -13]] },
  agPega: { n: 'Trator recolhedor', susp: 'reforcado', ag: 1, p: [['cabTrator', -2, 1, -4, '#e87a24'], ['longarina', -1, 0, -4], ['longarina', -1, 0, 0], ['longarina', -1, 0, -8], ['motorG', -2, 1, 0], ['bloco', 1, 0, -3], ['bloco', -2, 0, -3], ['rodaG', 2, -2, -5], ['rodaG', -3, -2, -5], ['rodaM', 1, -2, 1, '#e8c341'], ['rodaM', -2, -2, 1, '#e8c341'], ['recolh', -4, -1, 4]] },
  agColhe: { n: 'Colheitadeira', susp: 'carreta', ag: 1, p: [['cabine', -3, 1, 4, '#e8b13a'], ['chassi', -2, 0, -8], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['chassi', -2, 0, 4], ['motorC', -2, 1, -6], ['tanqueG9', -3, 1, -2], ['rodaX', 2, -2, 4], ['rodaX', -4, -2, 4], ['rodaX', 2, -2, 1], ['rodaX', -4, -2, 1], ['rodaM', 2, -2, -7], ['rodaM', -3, -2, -7], ['platC', -7, -1, 8], ['canoD', 1, 5, 0, null, 2]] },
  agColheG: { n: 'Colheitadeira gigante', susp: 'carreta', ag: 1, p: [['cabine', -3, 1, 4, '#2f8f3e'], ['chassi', -2, 0, -12], ['chassi', -2, 0, -8], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['chassi', -2, 0, 4], ['motorC', -2, 1, -10], ['graneleira', -3, 1, -6, '#2f8f3e'], ['rodaX', 2, -2, 4], ['rodaX', -4, -2, 4], ['rodaX', 2, -2, 1], ['rodaX', -4, -2, 1], ['rodaX', 2, -2, -11], ['rodaX', -4, -2, -11], ['rodaX', 2, -2, -8], ['rodaX', -4, -2, -8], ['platG', -11, -1, 8, '#2f8f3e'], ['canoDG', 1, 5, -1, null, 2]] },
  agArarG: { n: 'Trator gigante com arado', susp: 'carreta', ag: 1, p: [['cabTrator', -2, 1, -4, '#d8402f'], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['longarina', -1, 0, -8], ['motorC', -2, 1, 0], ['rodaG', 2, -2, -6], ['rodaG', -3, -2, -6], ['rodaG', 2, -2, -1], ['rodaG', -3, -2, -1], ['peso', -2, 0, 4], ['aradoG', -10, 0, -13]] },
  agPlantarG: { n: 'Trator gigante com plantadeira', susp: 'carreta', ag: 1, p: [['cabTrator', -2, 1, -4, '#d8402f'], ['chassi', -2, 0, -4], ['chassi', -2, 0, 0], ['longarina', -1, 0, -8], ['motorC', -2, 1, 0], ['rodaG', 2, -2, -6], ['rodaG', -3, -2, -6], ['rodaG', 2, -2, -1], ['rodaG', -3, -2, -1], ['peso', -2, 0, 4], ['plantadG', -10, 0, -12]] },
});
export const SUSP = { sem: { n: 'Sem', k: 9, d: .5, c: .06 }, normal: { n: 'Normal', k: 1, d: .4, c: .32 }, reforcado: { n: 'Reforçado', k: 2.4, d: .5, c: .3 }, carreta: { n: 'Carreta pesada', k: 4.5, d: .7, c: .26 }, monstro: { n: 'Monstro, bem alto', k: .62, d: .42, c: .62 }, corrida: { n: 'Corrida, baixo e firme', k: 1.8, d: .62, c: .16 } };

/* ---------- contas ---------- */
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
const add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z), sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z), mul = (a, s) => v3(a.x * s, a.y * s, a.z * s);
const cross = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, len = a => Math.hypot(a.x, a.y, a.z);
export const gira = (q, v) => { const u = q, t = mul(cross(u, v), 2); return add(add(v, mul(t, q.w)), cross(u, t)); };
const conj = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const qmul = (a, b) => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
export const qY = a => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), QI = { x: 0, y: 0, z: 0, w: 1 };
const local = (b, p) => gira(conj(b.rotation()), sub(p, b.translation())), mundoP = (b, p) => add(b.translation(), gira(b.rotation(), p));

/* ---------- fichas: encaixe, balanço ---------- */
export const tam = p => { const t = PECAS[p[0]].t, k = (p[5] | 0) % 3; if (p[5] === 6) return [t[1], t[0], t[2]]; return k === 1 ? [t[0], t[2], t[1]] : k === 2 ? [t[2], t[1], t[0]] : t; };
export const caixa = p => { const [, x, y, z] = p, s = tam(p); return { a: [x, y, z], b: [x + s[0], y + s[1], z + s[2]] }; };
export const centro = p => { const { a, b } = caixa(p); return v3((a[0] + b[0]) / 2 * C, (a[1] + b[1]) / 2 * C, (a[2] + b[2]) / 2 * C); };
export const bate = (p, q) => { const A = caixa(p), B = caixa(q); return [0, 1, 2].every(i => A.a[i] < B.b[i] && B.a[i] < A.b[i]); };
export function face(p, q) { // eixo da face em que duas peças encostam, ou -1 (rodas só prendem pela lateral)
  const A = caixa(p), B = caixa(q); let f = -1, n = 0;
  for (let i = 0; i < 3; i++) { if (A.b[i] === B.a[i] || B.b[i] === A.a[i]) { f = i; n++; } else if (!(A.a[i] < B.b[i] && B.a[i] < A.b[i])) return -1; }
  const rl = t => PECAS[t].roda && !PECAS[t].trem; return n !== 1 || (rl(p[0]) || rl(q[0])) && f !== 0 ? -1 : f;
}
export const encosta = (p, q) => face(p, q) >= 0;
export const redeDe = (ks, fios, on) => { const T = new Set(ks.filter(k => k.P.opaco).map(k => k.i)); return rede(ks, (fios || []).filter(([a, b]) => !T.has(a) && !T.has(b)), on || {}, face, caixa); }; // cano de combustível não é fio
export const meioRoda = (P, c) => P.trem ? v3(c.x, c.y - P.t[1] * C / 2 + P.roda, c.z) : c;
export function ligados(ps, raiz = 0) { const ok = new Set([raiz]), fila = [raiz]; while (fila.length) { const i = fila.pop(); ps.forEach((q, j) => { if (!ok.has(j) && encosta(ps[i], q)) { ok.add(j); fila.push(j); } }); } return ok; }
export function balanco(f) { // peso total, centro de massa e quanto cada eixo carrega
  let m = 0, c = v3(); for (const p of f.p) { const P = PECAS[p[0]], w = AV.massaP(P, p) + (P.agua || 0) + (P.comb || 0) + (P.acao === 'pa' ? 270 : 0); m += w; const k = centro(p); if (P.acao === 'pa') k.z += 1; c = add(c, mul(k, w)); }
  c = mul(c, 1 / (m || 1)); const R = f.p.filter(p => PECAS[p[0]].roda).map(p => centro(p).z), zf = Math.max(...R), zt = Math.min(...R);
  let sS = 0, sz = 0; for (const p of f.p) { const P = PECAS[p[0]]; if (P.S && P.sup !== 'leme' && P.camb >= 0) { const w = P.S * (P.sup === 'prof' ? .65 : 1); sS += w; sz += w * (centro(p).z + P.t[2] * C * .25); } } const asaZ = sS ? sz / sS : null;
  const frente = R.length > 1 && zf > zt ? (c.z - zt) / (zf - zt) : null; return { m, c, frente, rodas: R.length, asaZ };
}

const PARTE = 0x0002, FORA = 0x0004, CHAO = 0x0001, grp = (m, f) => ((m << 16) | f) >>> 0;
const G_PARTE = grp(PARTE, 0xffff & ~PARTE), G_FORA = grp(FORA, 0xffff), G_CHAO = grp(CHAO, 0xffff), G_RODA = grp(0x0008, CHAO | FORA);

export class Mundo {
  constructor(R, { altura = null, lado = 160, n = 160, maxFrag = 90, longe = null, vazio = false, suave = .42 } = {}) {
    this.suave = suave; this.R = R; this.w = new R.World(v3(0, -G, 0)); this.w.timestep = DT; this.w.numSolverIterations = 8;
    this.fila = new R.EventQueue(true); this.ents = new Set(); this.dono = new Map(); this.veics = []; this.maxFrag = maxFrag; this.t = 0; this.montes = []; this.ouve = () => {}; this.golpes = [];
    const ch = this.w.createRigidBody(R.RigidBodyDesc.fixed());
    if (altura) { const h = new Float32Array((n + 1) * (n + 1)); for (let c = 0; c <= n; c++) for (let r = 0; r <= n; r++) h[c * (n + 1) + r] = altura((c / n - .5) * lado, (r / n - .5) * lado); this.w.createCollider(R.ColliderDesc.heightfield(n, n, h, v3(lado, 1, lado)).setFriction(.9).setCollisionGroups(G_CHAO), ch); }
    else if (!vazio) this.w.createCollider(R.ColliderDesc.cuboid(200, 1, 200).setTranslation(0, -1, 0).setFriction(.9).setCollisionGroups(G_CHAO), ch);
    if (longe) { const { altura: A, lado: L, n: N } = longe, h = new Float32Array((N + 1) * (N + 1)); for (let c = 0; c <= N; c++) for (let r = 0; r <= N; r++) h[c * (N + 1) + r] = A((c / N - .5) * L, (r / N - .5) * L); this.w.createCollider(R.ColliderDesc.heightfield(N, N, h, v3(L, 1, L)).setFriction(.9).setCollisionGroups(G_CHAO), ch); }
    this.chao = ch;
  }
  fixo(t, p, q = QI) { const R = this.R; return this.w.createCollider(R.ColliderDesc.cuboid(t[0] / 2, t[1] / 2, t[2] / 2).setTranslation(p.x, p.y, p.z).setRotation(q).setFriction(.9).setCollisionGroups(G_CHAO), this.chao); }
  corpo(p, q = QI, v, w) { const d = this.R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinearDamping(.02).setAngularDamping(.08); if (v) d.setLinvel(v.x, v.y, v.z); if (w) d.setAngvel(w); return this.w.createRigidBody(d); }
  ent(o) { this.ents.add(o); o.rev = 0; return o; }
  tira(e) { if (!this.ents.delete(e)) return; for (let i = 0; i < e.body.numColliders(); i++) this.dono.delete(e.body.collider(i).handle); this.w.removeRigidBody(e.body); }
  col(desc, body, dono, g, limiar = 2e4) { const R = this.R; desc.setCollisionGroups(g).setActiveEvents(R.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(limiar); const c = this.w.createCollider(desc, body); this.dono.set(c.handle, dono); return c; }

  /* ----- cargas e cenário ----- */
  carga(tipo, p, q = QI) {
    const R = this.R, D = CARGAS[tipo], e = this.ent({ tipo: 'carga', carga: tipo, body: this.corpo(p, q), r: D.r }); let d;
    if (D.t) d = R.ColliderDesc.cuboid(D.t[0] / 2, D.t[1] / 2, D.t[2] / 2);
    else if (D.cil) d = R.ColliderDesc.cylinder(D.cil[1] / 2, D.cil[0]).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    else { const pts = []; for (let i = 0; i < 16; i++) { const y = 1 - 2 * (i + .5) / 16, a = i * 2.4, s = Math.sqrt(1 - y * y), k = D.pedra * (1 + .16 * Math.sin(i * 5.1)); pts.push(Math.cos(a) * s * k * 1.1, y * k * .85, Math.sin(a) * s * k); } e.pts = pts; d = R.ColliderDesc.convexHull(new Float32Array(pts)); }
    e.c = this.col(d.setMass(D.m + (D.agua || 0) + (D.solto ? D.solto[1] : 0)).setFriction(.75), e.body, e, G_FORA, 1.5e4);
    if (D.agua) { e.agua = agua(D.agua, D.t[0], D.t[1], D.t[2], D.m, D.liq); e.agua.pos = v3(); } return e;
  }
  solto(tipo, t, m, p, q = QI, r = 1e9) { const e = this.ent({ tipo, t, r, body: this.corpo(p, q) }); e.c = this.col(this.R.ColliderDesc.cuboid(t[0] / 2, t[1] / 2, t[2] / 2).setMass(m).setFriction(.8), e.body, e, G_FORA, 6e3); e.body.sleep(); return e; }
  frag(k, t, m, p, q, v, w, cor) { // fragmento: some depois de um tempo; o mais velho sai quando passa do limite
    const fs = [...this.ents].filter(e => e.tipo === 'frag'); if (fs.length >= this.maxFrag) this.tira(fs[0]);
    const e = this.ent({ tipo: 'frag', k, t, cor, fim: this.t + 14 + Math.random() * 6, body: this.corpo(p, q, v, w) }); const R = this.R;
    this.w.createCollider((k === 'fruta' ? R.ColliderDesc.ball(t[0] / 2) : R.ColliderDesc.cuboid(t[0] / 2, t[1] / 2, t[2] / 2)).setMass(m).setFriction(.7).setCollisionGroups(G_FORA), e.body); return e;
  }
  estilhaca(e, vel) {
    const b = e.body, q = b.rotation(), v0 = b.linvel(), T = e.t || CARGAS[e.carga].t, rnd = () => Math.random() - .5, kick = Math.min(4, len(vel || v0) * .35 + .8);
    const N = e.tipo === 'cerca' ? 5 : 8, cx = [];
    for (let i = 0; i < N; i++) { const o = e.tipo === 'cerca' ? v3(rnd() * T[0] * .7, (i / N - .4) * T[1], 0) : v3((i % 2 - .5) * T[0] * .8, ((i >> 1) % 2 - .5) * T[1] * .8, ((i >> 2) - .5) * T[2] * .8); cx.push([mundoP(b, o), o]); }
    const fruta = e.tipo === 'carga'; const dens = e.c.mass() / N; this.tira(e); const base = vel || v0;
    cx.forEach(([p, o], i) => this.frag('tabua', e.tipo === 'cerca' ? [.7 + Math.random() * .5, .12, .06] : [T[0] * .85, .14, .05], Math.max(2, dens * .5), p, qmul(q, { x: 0, y: i % 2 ? .707 : 0, z: 0, w: i % 2 ? .707 : 1 }), add(mul(base, .7), v3(rnd() * kick * 2, Math.random() * kick, rnd() * kick * 2)), v3(rnd() * 9, rnd() * 9, rnd() * 9)));
    if (fruta) for (let i = 0; i < 8; i++) this.frag('fruta', [.17, .17, .17], .6, add(cx[i % N][0], v3(rnd() * .2, .1, rnd() * .2)), QI, add(mul(base, .6), v3(rnd() * 3, Math.random() * 2, rnd() * 3)));
    this.ouve('estilhaco', { p: cx[0][0], madeira: 1 });
  }
  veiculo(ficha, p, ang = 0) { const v = new Veiculo(this, ficha, p, qY(ang)); this.veics.push(v); return v; }
  tiraVeiculo(v) { v.some(); this.veics = this.veics.filter(x => x !== v); }

  passo() {
    this.t += DT; for (const v of this.veics) v.passo(DT);
    for (const e of this.ents) { if (e.tipo === 'carga' && CARGAS[e.carga].solto) AR.solta1(this, e, DT); if (e.agua) balanca(this, e.body, e.agua, e.c, DT); if (e.fim && this.t > e.fim) this.tira(e); else if (e.body.translation().y < -30 && !e.v) this.tira(e); }
    AV.cargasAgua(this, DT); this.w.step(this.fila); this.golpes.length = 0;
    this.fila.drainContactForceEvents(ev => { const f = ev.totalForceMagnitude() / 1000, a = this.dono.get(ev.collider1()), b = this.dono.get(ev.collider2()); if (f > 25) { if (a) this.golpes.push([a, f, b]); if (b) this.golpes.push([b, f, a]); } });
    let pior = 0, pp = null; for (const [d, f, o] of this.golpes) {
      if (d.est) { this.ouve('estatico', { d, f, o }); continue; } if (d.bloco) { if (this.cb) this.cb.bateBloco(d, f, o); continue; } if (d.eu || !d.peca && !d.body) continue;
      const e = d.peca ? d.v.chassi : d; if (!e.body.isValid()) continue; if (f > pior) { pior = f; pp = e.body.translation(); }
      if (d.peca) { const fs = f * this.suave; d.v.golpe(d, fs); if (this.cb && fs > d.P.r * .55) { if (d.P.roda && !d.P.trem) this.cb.fura(d, 3); if (d.agua) this.cb.furaTanque(d, .7); else if (d.comb > 5 && fs > d.P.r * .8) this.cb.estouraTanque(d); } } else if (this.ents.has(d) && d.b) { if (f > d.r) this.cb.entulho(d); } else if (this.ents.has(d) && d.tipo !== 'gongo' && f > d.r) { if (d.carga === 'dinamite' && this.cb) { this.cb.estouraCarga(d); continue; } if (d.agua && this.cb) { this.cb.furaTanque(d, .8); continue; } const ov = o && (o.peca ? o.v.chassi.body : o.body), vel = ov && ov.isValid() ? { ...ov.linvel() } : null; if (d.agua) { if (!d.agua.furo) { d.agua.furo = 1; this.ouve('furou', { p: d.body.translation() }); } } else this.estilhaca(d, vel); }
    }
    if (pior > 90) this.ouve('batida', { f: pior, p: pp }); if (this.cb) this.cb.passo(DT);
  }
}

/* ---------- água: pesa, balança e vaza ---------- */
const agua = (max, L, H, W, casca, liq = 'agua') => ({ max, liq, q: max, L, H, W, casca, sx: 0, sz: 0, vx: 0, vz: 0, u: null, f: v3(0, G, 0), furo: 0 });
function balanca(M, body, a, col, dt) {
  const pos = mundoP(body, a.pos), v = body.velocityAtPoint(pos); if (!a.u) a.u = { ...v };
  const ac = mul(sub(v, a.u), 1 / dt); a.u = { x: v.x, y: v.y, z: v.z }; const alvo = gira(conj(body.rotation()), v3(cl(ac.x, -14, 14), cl(ac.y, -6, 14) + G, cl(ac.z, -14, 14)));
  a.f = add(a.f, mul(sub(alvo, a.f), .22)); const fy = Math.max(3, a.f.y), nv = a.q / a.max;
  for (const [s, u, k, S] of [['sx', 'vx', 'x', a.L], ['sz', 'vz', 'z', a.W]]) { const w2 = G * Math.PI / S * Math.tanh(Math.PI * Math.max(.08, a.H * nv) / S), al = cl(-a.f[k] / fy, -1, 1); a[u] += (w2 * (al - a[s]) - .22 * Math.sqrt(w2) * a[u]) * dt; a[s] = cl(a[s] + a[u] * dt, -1, 1); }
  if (a.q > 1) { const h = Math.max(.1, a.H * nv), lim = Math.min(1, 2 * (1 - nv + .12)); const o = v3(cl(a.sx * a.L * a.L / 12 / h, -a.L / 4, a.L / 4) * lim, -a.H * (1 - nv) / 2, cl(a.sz * a.W * a.W / 12 / h, -a.W / 4, a.W / 4) * lim);
    if (!body.isSleeping()) { const t = cross(gira(body.rotation(), o), v3(0, -a.q * G, 0)); body.applyTorqueImpulse(mul(t, dt), false); } }
  if (a.furo && a.q > 0) { const g = Math.min(a.q, Math.min(60, a.max * .045) * dt); a.q -= g; a.va = (a.va || 0) + g; col.setMass(a.casca + a.q); M.ouve('vaza', { p: pos, a }); if (M.cb && a.va > a.max * .008) { if (a.liq === 'agua') M.cb.jatos.push({ p: v3(pos.x, pos.y - a.H / 2, pos.z), f: .5 }); M.cb.derrama(pos, a.liq, a.va); a.va = 0; } }
}

/* ---------- veículo ---------- */
export const raioPneu = k => k.aro ? .66 : .8 + .2 * (k.ar ?? 1), aderePneu = k => (1.5 + k.P.roda * .5) * (k.aro ? .22 : .42 + .58 * (k.ar ?? 1));
class Veiculo {
  constructor(M, ficha, p, q) {
    this.M = M; this.ficha = ficha; this.ctl = { acel: 0, dir: 0, freio: 0, foguete: 0, cacamba: 0, pa: 0, tomba: 0, motor: 0, px: 0, py: 0, sobe: 0, para: 0 }; this.on = { A: true, B: true }; this.assist = true; this.tr = 0; this.trA = 0; this.ligado = false; this.iz = 0; this.ie = 0; this.estol = -9; this.sujo = true; this.fios = ficha.f || []; this.reduz = false; this.macaco = -9; this.dir = 0; this.gMax = .58; this.vMax = 24; this.pin = null; this.rebo = null;
    const raiz = Math.max(0, ficha.p.findIndex(x => PECAS[x[0]].cab)), ok = ligados(ficha.p, raiz);
    this.chassi = M.ent({ tipo: 'chassi', v: this, body: M.corpo(p, q), pecas: new Set() }); this.chassi.body.setCanSleep?.(false);
    this.pecas = ficha.p.map((x, i) => ({ peca: 1, v: this, i, x, P: PECAS[x[0]], tipo: x[0], c: centro(x), w: meioRoda(PECAS[x[0]], centro(x)), t: tam(x), q: VIRA[vir(PECAS[x[0]], x)], d: v3(...DIRS[vir(PECAS[x[0]], x)]), n: 0, def: 0, comb: PECAS[x[0]].comb || 0, bat: 1, dano: 0, raiz: i === raiz, preso: false, sorte: undefined })).filter(k => ok.has(k.i));
    this.porI = new Map(this.pecas.map(k => [k.i, k])); this.mem = new Map(); this.G = AR.grupos(ficha.p, raiz, ok); this.viz = new Map(this.pecas.map(a => [a, this.pecas.filter(b => a !== b && encosta(a.x, b.x))]));
    this.pecas.forEach(k => { if (k.P.agua) { const t = k.P.t; k.agua = agua(k.P.agua, t[0] * C, t[1] * C, t[2] * C, k.P.m, k.P.liq); k.agua.pos = k.c; } if (k.P.gran) k.gran = { q: 0, max: k.P.gran, k: '', cor: '#e6b93c', alvo: 0 }; this.prende(k); }); AR.comecaProg(this); AV.comeca(this); this.montado = true; AR.juntas(this); this.rodas();
  }
  colidePeca(k, ent, g) {
    const R = this.M.R, t = k.t; let pos = k.c, hx = t[0] * C / 2 - .01, hy = t[1] * C / 2 - .01, hz = t[2] * C / 2 - .01; if (k.P.S) { if (k.P.sup === 'leme') hx = .07; else hy = .08; } if (k.P.trem) { hy = .3; hz = hx = .12; pos = v3(k.c.x, k.c.y + k.P.t[1] * C / 2 - .32, k.c.z); } else if (k.P.D) { hx *= .5; hy *= k.P.ax === 1 ? .9 : .5; hz *= k.P.ax === 1 ? .5 : .9; } else if (k.P.roda && g === G_PARTE) { hy = k.P.roda * .42; hz = k.P.roda * .8; }
    const mb = ent !== this.chassi; if (k.P.concha || k.P.garfo || k.P.areia && !k.P.acao) { pos = v3(k.c.x, k.c.y, k.c.z - hz + .06); hz = .06; if (k.P.garfo) pos.z = k.c.z - hz * 0 - t[2] * C / 2 + .07; }
    const d = k.P.roda && !k.P.trem && (g !== G_PARTE || mb) ? R.ColliderDesc.cylinder(hx, k.P.roda).setRotation({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) : R.ColliderDesc.cuboid(hx, hy, hz);
    k.col = this.M.col(d.setTranslation(pos.x, pos.y, pos.z).setMass(AV.massaP(k.P, k.x) + (k.lq || 0) + (k.agua ? k.agua.q : 0) + (k.gran ? k.gran.q : 0) + k.comb).setFriction(k.P.atrito || (mb && k.P.roda ? .06 : .45)), ent.body, k, g); k.cols2 = null; if (k.P.garfo || k.P.areia && !k.P.acao) { const X = R.ColliderDesc, c = (sx, sy, sz, x, y, z) => this.M.col(X.cuboid(sx, sy, sz).setTranslation(k.c.x + x, k.c.y + y, k.c.z + z).setMass(5).setFriction(.7), ent.body, k, g, 4e4), H = t[1] * C / 2, W = t[0] * C / 2, L = t[2] * C / 2; k.cols2 = k.P.garfo ? [-1, 1].map(s => c(.09, .035, L - .06, s * W * .55, -H + .05, .06)) : [c(W - .02, .035, L - .02, 0, -H + .05, 0), ...[-1, 1].map(s => c(.03, H * .7, L - .05, s * (W - .03), -H * .3, 0))]; } k.ent = ent; ent.pecas.add(k); ent.rev++;
  }
  prende(k) { this.sujo = true; this.colidePeca(k, AR.membro(this, k), G_PARTE); k.preso = true; if (k.P.acao) this.acao(k); if (this.montado) AR.juntas(this); }
  acao(k) { // caçamba e pá são corpos próprios, movidos por pistão
    const M = this.M, R = M.R, cb = k.ent.body, p = cb.translation(), q = cb.rotation(), v = cb.linvel(), t = k.P.t, X = R.ColliderDesc, B = () => M.corpo(p, q, v, cb.angvel());
    const cx = (e, sx, sy, sz, x, y, z, m) => { const c = M.col(X.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(x, y, z).setMass(m).setFriction(.7), e.body, k, G_PARTE, 4e4); return c; };
    const junta = (a, b, an, lo, hi, kk, dd, mx) => { const j = M.w.createImpulseJoint(R.JointData.revolute(an, an, v3(1, 0, 0)), a, b, true); j.setContactsEnabled(false); j.setLimits(lo, hi); j.configureMotorModel(R.MotorModel.ForceBased); j.setMotorMaxForce(mx); j.kk = kk; j.dd = dd; j.configureMotorPosition(0, kk, dd); return j; };
    if (k.P.acao === 'cacamba') {
      const W = t[0] * C, H = t[1] * C, L = t[2] * C, y0 = k.c.y - H / 2 + .06, e = M.ent({ tipo: 'acao', sub: 'cacamba', k, v: this, body: B() }); k.col.setShape(new R.Cuboid(.3, .03, L / 2 - .3)); k.col.setTranslationWrtParent(v3(k.c.x, k.c.y - H / 2 + .03, k.c.z)); k.col.setMass(60);
      cx(e, W, .08, L, k.c.x, y0 + .04, k.c.z, 200); for (const s of [-1, 1]) cx(e, .07, H - .1, L, k.c.x + s * (W / 2 - .035), y0 + H / 2, k.c.z, 70); cx(e, W, H - .1, .07, k.c.x, y0 + H / 2, k.c.z + L / 2 - .035, 60); cx(e, W, .22, .06, k.c.x, y0 + .15, k.c.z - L / 2 + .03, 20);
      k.cx = { W, H, L, y0, c: k.c }; k.es = [e]; k.js = [junta(cb, e.body, v3(k.c.x, y0, k.c.z - L / 2 + .1), -.95, .01, 3e6, 3e5, 4e5)]; k.ang = 0;
    } else {
      const zf = k.c.z + t[2] * C / 2, y = k.c.y + .2, L = 1.45, a = M.ent({ tipo: 'acao', sub: 'braco', k, v: this, body: B() }), b = M.ent({ tipo: 'acao', sub: 'balde', k, v: this, body: B() });
      for (const s of [-1, 1]) cx(a, .12, .16, L, k.c.x + s * .34, y, zf + L / 2, 55); cx(b, 2, .06, .9, k.c.x, y - .5, zf + L + .5, 70); cx(b, 2, .7, .06, k.c.x, y - .16, zf + L + .05, 60); for (const s of [-1, 1]) cx(b, .05, .4, .8, k.c.x + s * .97, y - .3, zf + L + .45, 15);
      k.cx = { y, zf, L, c: k.c }; k.es = [a, b]; k.js = [junta(cb, a.body, v3(k.c.x, y, zf), -1.2, .8, 1.6e6, 1.6e5, 9e4), junta(a.body, b.body, v3(k.c.x, y, zf + L), -1.7, 2.4, 9e5, 7e4, 5e4)]; k.ang = 0; k.tomba = 0;
    }
  }
  rodas() { // refaz as rodas presas; cada uma com sua mola
    const M = this.M; if (this.vc) this.vc.free(); this.vc = null; { const ct = AV.controles(this); this.temDir = false; for (const k of this.pecas) { k.pv = null; if (!k.preso || !k.P.roda || k.P.trem || k.ent === this.chassi) continue; const j = this.G.js.find(j => j[1] === 0 && j[2] === this.G.g[k.i]), a = j && this.porI.get(j[0]), e = a && AR.eixoDe(a); if (a && ct.has(a) && Math.abs(e.y) > .9) { k.pv = { a, s: Math.sign(e.y) }; this.temDir = true; k.col.setCollisionGroups(grp(PARTE, FORA)); } } } // roda presa numa junta que obedece ao volante vira de verdade
    const rs = this.R = this.pecas.filter(k => k.preso && (k.ent === this.chassi || k.pv) && k.P.roda && !(k.P.trem && this.trA > .4)); if (!rs.length) return;
    const vc = this.vc = M.w.createVehicleController(this.chassi.body); vc.indexUpAxis = 1; vc.setIndexForwardAxis = 2; const S = SUSP[this.ficha.susp || 'normal'], zs = rs.map(k => k.w.z), zm = (Math.min(...zs) + Math.max(...zs)) / 2, uma = Math.max(...zs) - Math.min(...zs) < .3;
    const kk = G / (Math.max(this.ficha.reboque || rs.length < 1 ? 3 : 1, rs.length) * .1) * S.k * (this.G.js.length ? this.massa() / this.chassi.body.mass() : 1), rest = S.c + .02, sag = Math.min(.1 / S.k, S.c);
    rs.forEach((k, i) => { vc.addWheel(v3(k.w.x, k.w.y + rest - sag, k.w.z), v3(0, -1, 0), v3(-1, 0, 0), rest, k.P.roda * raioPneu(k)); const cf = AV.rodaCfg(this, k); k.atr = aderePneu(k) * cf.atr; k.vd = cf.md === 3 ? -1 : 1; k.lis = 1; vc.setWheelSuspensionStiffness(i, kk); vc.setWheelMaxSuspensionTravel(i, S.c); vc.setWheelSuspensionCompression(i, Math.min(60 / rs.length, 2 * S.d * Math.sqrt(kk))); vc.setWheelSuspensionRelaxation(i, Math.min(66 / rs.length, 2.4 * S.d * Math.sqrt(kk))); vc.setWheelMaxSuspensionForce(i, 9e5); vc.setWheelFrictionSlip(i, k.atr); vc.setWheelSideFrictionStiffness(i, .8); k.dirige = !k.pv && !this.ficha.reboque && !uma && (cf.md ? cf.md !== 2 : k.c.z > zm + .1); k.gz = k.c.z - zm; }); { const t = rs.filter(k => !k.dirige), z = t.map(k => k.w.z), m = z.reduce((a, b) => a + b, 0) / (t.length || 1); this.solta2 = t.length > 2 && Math.max(...z) - Math.min(...z) > .4 && !(this.ficha.reboque ? 0 : !rs.some(k => k.dirige)); for (const k of t) k.dz = k.w.z - m; } // eixos de trás se alinham à curva, para não arrastar o pneu
  }
  get kw() { return this.pecas.reduce((s, k) => s + (k.preso && k.P.kw ? this.forcaDe(k) : 0), 0); }
  get vel() { const b = this.chassi.body; return dot(b.linvel(), gira(b.rotation(), v3(0, 0, 1))); }
  tem(f) { return this.pecas.some(k => k.preso && f(k)); }
  passo(dt) {
    if (this.trilho) { if (this.sujo) this.refaz(); for (const k of this.pecas) { if (k.gran) this.grao(k, dt); if (k.agua && k.agua.furo) balanca(this.M, k.ent.body, k.agua, k.col, dt); } return; } // no trilho quem move é o comboio
    if (this.M.t < this.macaco) for (const x of this.corpos()) { x.setLinvel(v3(), true); x.setAngvel(v3(), true); }
    const c = this.ctl, b = this.chassi.body, v = this.vel, vm = this.reduz ? 6 : this.vMax; b.wakeUp();
    this.dir += (c.dir * this.gMax / (1 + Math.abs(v) * .13) - this.dir) * Math.min(1, dt * 7); if (this.sujo) this.refaz(); this.reparte(); let F = 0, br = 0, ac = c.acel;
    if (ac && v * ac < -.8) { br = 1; ac = 0; } if (c.freio) { br = 1; ac = 0; }
    const forca = k => { // cada roda recebe do motor pelo eixo (com a redução das engrenagens) ou pela ligação direta
      if (!ac || k.P.trem) return 0; const kw = this.kwDe(k); if (!kw) return 0; const r = this.rd.c.get(k)[0].r, av = Math.abs(v); if (r != null) { const q = Math.max(.01, Math.abs(r)), mx = Math.min(70, 188.5 * k.P.roda * q); return ac * Math.min(kw * 950 / Math.max(1, av), 7.43 * kw / (k.P.roda * q)) * cl((mx - av) * .8, 0, 1); }
      const lim = ac < 0 ? Math.min(vm, 6) : vm; return ac * Math.min(kw * 800 / Math.max(1, av), kw * (this.reduz ? 330 : 125)) * cl((lim - av) * 1.2, 0, 1); };
    if (this.vc) { const n = this.R.length, m = this.massa(), sb = this.voa || !ac ? 0 : gira(b.rotation(), v3(0, 0, 1)).y * ac, anti = sb > .1 && this.R.some((k, i) => k.gz * ac > .1 && !this.vc.wheelIsInContact(i)) ? cl(1 - (sb - .1) * 7, 0, 1) : 1; // motor forte demais não vira o carro para trás
      this.R.forEach((k, i) => { const Fi = n === 1 ? cl(forca(k), -m * 2.4, m * 2.4) : forca(k) * anti; F += Fi; this.vc.setWheelEngineForce(i, Fi); this.vc.setWheelBrake(i, br ? m * (this.voa ? .07 : .16) / n * (this.ficha.reboque ? .5 : 1) : !ac && !this.ficha.reboque && !this.voa ? m * (Math.abs(v) < .6 ? .08 : .008) / n : 0); if (k.murcha) this.vc.setWheelBrake(i, (this.vc.wheelBrake(i) || 0) + m * .0035 * (1 - (k.ar ?? 1)) * (Math.abs(v) > .4 ? 1 : 0)); if (k.pv) { const g = k.pv.a.ang * k.pv.s, o = k.pv.a.c, dx = k.w.x - o.x, dz = k.w.z - o.z, y = this.vc.wheelChassisConnectionPointCs(i).y; this.vc.setWheelChassisConnectionPointCs(i, v3(o.x + dx * Math.cos(g) + dz * Math.sin(g), y, o.z - dx * Math.sin(g) + dz * Math.cos(g))); this.vc.setWheelSteering(i, g); } else if (k.dirige) this.vc.setWheelSteering(i, this.dir * k.vd); else if (this.solta2) this.vc.setWheelSteering(i, Math.abs(v) > .6 ? cl(Math.atan(b.angvel().y * k.dz / v), -.35, .35) : 0); }); if (this.rebo && this.rebo.vc) this.rebo.ctl.freio = br ? 1 : 0; this.F = F; this.vc.updateVehicle(dt, undefined, G_RODA); } this.voo(dt);
    for (const k of this.pecas) {
      if (k.agua) balanca(this.M, k.ent.body, k.agua, k.col, dt); if (k.gran) this.grao(k, dt); if (!k.preso) continue;
      if (k.P.empuxo && c.foguete) { const d = gira(b.rotation(), mul(k.d, k.P.empuxo * dt)); b.applyImpulseAtPoint(d, mundoP(b, k.c), true); this.M.ouve('fogo', { p: mundoP(b, add(k.c, mul(k.d, -.7))), d }); }
      if (k.js && k.P.acao === 'cacamba') { k.ang = cl(k.ang + c.cacamba * .42 * dt, 0, .92); k.js[0].configureMotorPosition(-k.ang, k.js[0].kk, k.js[0].dd); }
      if (k.js && k.P.acao === 'pa') { k.ang = cl(k.ang + c.pa * .5 * dt, -.7, 1.15); k.tomba = cl(k.tomba + c.tomba * 1.1 * dt, -.5, 1.1); k.js[0].configureMotorPosition(-k.ang, k.js[0].kk, k.js[0].dd); k.js[1].configureMotorPosition(k.ang + k.tomba, k.js[1].kk, k.js[1].dd); }
    }
    if (this.arts.length || this.res.length || this.seqs.length || this.temMec) AR.passoArt(this, dt); AV.passoAv(this, dt); if (this.M.verF) this.esforco(dt);
    if (this.pin && this.rebo) { const d = len(sub(mundoP(b, this.pa), mundoP(this.rebo.chassi.body, this.pb))); if (d > .45) this.desengata(); else { // batente do engate: a carreta não dobra por cima do trator
      const rb = this.rebo.chassi.body, a = gira(b.rotation(), v3(0, 0, 1)), z = gira(rb.rotation(), v3(0, 0, 1)), y = Math.atan2(cross(a, z).y, dot(a, z)), ex = Math.abs(y) - .85, w = rb.angvel().y - b.angvel().y; if (ex > 0) { const T = (-Math.sign(y) * ex * 14 - w * 3) * Math.min(this.massa(), this.rebo.massa()) * dt * 1.6; rb.applyTorqueImpulse(v3(0, T, 0), true); b.applyTorqueImpulse(v3(0, -T, 0), true); } } }
  }
  grao(k, dt) { // enche aos poucos, pesa de verdade e derrama se virar
    const g = k.gran, q0 = g.q; if (g.q !== g.alvo) g.q += cl(g.alvo - g.q, -g.max * .16 * dt - 60 * dt, g.max * .16 * dt + 60 * dt); if (g.q > 1 && gira(k.ent.body.rotation(), v3(0, 1, 0)).y < .3) { const d = Math.min(g.q, g.max * .3 * dt); g.q -= d; g.alvo = g.q; g.perdeu = (g.perdeu || 0) + d; if (g.solto) AR.despeja(this.M, mundoP(k.ent.body, k.c), d, g.solto, k); this.M.ouve('derrama', { k, kg: d, p: mundoP(k.ent.body, k.c) }); }
    if (g.q !== q0) { g.tm = (g.tm || 0) + dt; if (g.tm > .12 || g.q === g.alvo) { g.tm = 0; k.col.setMass(k.P.m + g.q); } if (g.q > q0) this.M.ouve('enche', { k, p: mundoP(k.ent.body, k.c) }); } }
  granel() { return this.pecas.filter(k => k.preso && k.gran); }
  comboio() { const L = [this]; let a = this; while (a.rebo && L.length < 12) { a = a.rebo; L.push(a); } return L; }
  /* ----- força e voo ----- */
  tanquesDe(k) { const q = baseP(k.tipo) === 'motorA' ? ['gasolina', 'etanol'] : ['diesel']; if (!k.canos) { const v = k.canos = new Set(), fl = [k]; while (fl.length) { const a = fl.pop(); for (const t of this.pecas) if (t.P.opaco && t.preso && !v.has(t) && (this.viz.get(a).includes(t) || this.fios.some(([x, y]) => x === a.i && y === t.i || y === a.i && x === t.i))) { v.add(t); fl.push(t); } } } return [...k.canos].filter(t => t.preso && t.agua && q.includes(t.agua.liq) && t.agua.q > .05); }
  forcaDe(k) { return k.P.bat && k.bat <= 0 || !k.P.bat && this.usaTq && !k.temC ? 0 : k.P.kw * (1 - k.dano * .6) * AV.forcaX(this, k); }
  refaz() { // recalcula transmissão, fios, inércia e o que o veículo sabe fazer
    this.sujo = false; for (const k of this.pecas) k.canos = null; this.rd = redeDe(this.pecas, this.fios, this.on); const ps = this.pecas.filter(k => k.preso), b = this.chassi.body; this.pesos = new Map();
    this.sup = ps.filter(k => k.P.S); this.usaTq = this.pecas.some(k => k.P.opaco); this.cx0 = null; this.rots = ps.filter(k => k.P.D && !k.P.cauda && k.d.y > .9); this.hels = ps.filter(k => k.P.D && !k.P.cauda && k.d.y <= .9); this.caudas = ps.filter(k => k.P.cauda); this.mfs = ps.filter(k => k.P.mf); this.tqs = ps.filter(k => k.P.comb); this.temAsa = this.sup.filter(k => k.P.camb > 0).length > 1;
    this.temMec = ps.some(k => k.P.cabo || k.P.estab); const mz = this.rots.reduce((s, k) => s + k.c.z, 0) / (this.rots.length || 1); this.rots.forEach(k => k.sg = this.rots.length > 1 ? (k.c.x >= 0 ? 1 : -1) * (k.c.z >= mz - .01 ? 1 : -1) : 1); this.hels.forEach((k, i) => k.sg = i % 2 ? -1 : 1); this.voa = !this.ficha.reboque && (this.rots.length > 0 || this.temAsa || ps.some(k => k.P.bal) || this.mfs.some(k => k.d.y > .9));
    b.recomputeMassPropertiesFromColliders(); this.com = { ...b.localCom() }; const I = v3(40, 40, 40); let w = [0, 0], h = [0, 0], l = [0, 0]; for (const k of ps) { if (k.ent !== this.chassi) continue; const m = k.P.m + k.comb + (k.agua ? k.agua.q : 0) + (k.gran ? k.gran.q : 0), d = sub(k.c, this.com), [a, e, z] = k.t.map(x => x * C); I.x += m * (d.y * d.y + d.z * d.z + (e * e + z * z) / 12); I.y += m * (d.x * d.x + d.z * d.z + (a * a + z * z) / 12); I.z += m * (d.x * d.x + d.y * d.y + (a * a + e * e) / 12); if (!k.P.S && !k.P.D && !k.P.trem && !k.P.T) { w = [Math.min(w[0], k.c.x - a / 2), Math.max(w[1], k.c.x + a / 2)]; h = [Math.min(h[0], k.c.y - e / 2), Math.max(h[1], k.c.y + e / 2)]; l = [Math.min(l[0], k.c.z - z / 2), Math.max(l[1], k.c.z + z / 2)]; } }
    this.I = I; const W = w[1] - w[0], H = h[1] - h[0], L = l[1] - l[0]; this.CdA = v3(H * L * .7, W * L * .7, W * H * .22); this.turbos = this.rads = undefined; this.gMax = AV.giraMax(this); const kw = this.kw / Math.max(.3, this.massa() / 1000); this.vMax = AV.vMax(kw); if (!this.voa && !this.ficha.reboque) { const A = AV.cxDe(ps.map(k => k.x)); this.CdA.z = Math.max(1, A.area) * A.cx; }
  }
  reparte() { if (this.usaTq) for (const k of this.pecas) if (k.P.kw && !k.P.bat && k.preso) { const t = this.tanquesDe(k); k.temC = t.length > 0; if (t.length && this.pesos.has(k)) t[0].agua.q = Math.max(0, t[0].agua.q - k.P.kw * 2.6 / 3600 / 60); } // cada motor divide a força entre o que está ligado a ele e em uso
    const c = this.ctl, thr = c.motor || Math.max(0, c.acel); if (c.sobe > 0) this.ligado = true; this.pesos.clear(); for (const [k, fs] of this.rd.c) { k.uso = k.P.lam ? (this.corte9 ? 1.5 : 0) : k.P.hn ? (c.acel || c.motor ? 2 : 0) : k.P.roda ? (c.acel ? 1 : 0) : k.P.cauda ? (this.ligado ? 5 : 0) : k.P.D ? (k.d.y > .9 ? this.ligado : thr > 0) ? k.P.D * k.P.D : 0 : 0; if (k.uso) for (const f of fs) this.pesos.set(f.s, (this.pesos.get(f.s) || 0) + k.uso); }
  }
  kwDe(k) { const fs = this.rd.c.get(k); if (!fs || !k.uso) return 0; return fs.reduce((s, f) => s + this.forcaDe(f.s) * f.ef * k.uso / this.pesos.get(f.s), 0); }
  get tanque() { const t = this.pecas.filter(k => k.P.opaco); return t.length ? t.reduce((s, k) => s + (k.preso ? k.agua.q : 0), 0) / t.reduce((s, k) => s + k.agua.max, 0) : null; }
  get combustivel() { const t = this.pecas.filter(k => k.P.comb); return t.length ? t.reduce((s, k) => s + (k.preso ? k.comb : 0), 0) / t.reduce((s, k) => s + k.P.comb, 0) : null; }
  get carga() { const t = this.pecas.filter(k => k.P.bat); return t.length ? t.reduce((s, k) => s + (k.preso ? k.bat : 0), 0) / t.length : null; }
  /* esforço de cada peça: o peso que ela segura, a alavanca e as pancadas recentes */
  esforco(dt) { if (this.esN !== this.pecas.length * 1000 + this.faltam) { this.esN = this.pecas.length * 1000 + this.faltam; const raiz = this.pecas.find(k => k.raiz), pai = new Map([[raiz, null]]), ord = [raiz]; for (let i = 0; i < ord.length; i++) for (const z of this.viz.get(ord[i])) if (z.preso && !pai.has(z)) { pai.set(z, ord[i]); ord.push(z); } for (const k of ord) { k.sm9 = k.P.m; k.sc9 = mul(k.c, k.P.m); } for (let i = ord.length - 1; i > 0; i--) { const k = ord[i], p = pai.get(k); p.sm9 += k.sm9; p.sc9 = add(p.sc9, k.sc9); } for (const k of ord) { const c = mul(k.sc9, 1 / k.sm9); k.lv9 = Math.hypot(c.x - k.c.x, c.z - k.c.z); k.ap9 = pai.get(k); } }
    const v = this.chassi.body.linvel(), a = this.v09 ? Math.min(60, len(v3((v.x - this.v09.x) / dt, (v.y - this.v09.y) / dt + G, (v.z - this.v09.z) / dt))) : G; this.v09 = { ...v }; this.a09 = (this.a09 ?? G) + (a - (this.a09 ?? G)) * Math.min(1, dt * 14); for (const k of this.pecas) { if (!k.preso) continue; const ex = k.peso && k.peso.body && k.peso.body.isValid() ? k.peso.body.mass() : 0, f = k.raiz ? 0 : (k.sm9 + ex) * this.a09 * (1 + (k.lv9 || 0) * 1.6) / 1000 / Math.min(4000, k.P.r) * 13; k.pan = Math.max(0, (k.pan || 0) - dt * .55); k.esf = Math.max(f / (f + .9), k.pan, k.dano); } }
  voo(dt) {
    const c = this.ctl, b = this.chassi.body, q = b.rotation(), qi = conj(q), M = this.M, vel = { ...b.linvel() }, w = { ...b.angvel() }, alt = b.translation().y, rho = 1.2 * Math.exp(-Math.max(0, alt) / 8500), com = this.com, sp = len(vel);
    const f = gira(q, v3(0, 0, 1)), u = gira(q, v3(0, 1, 0)), l = gira(q, v3(1, 0, 0)), wl = gira(qi, w), vl = gira(qi, vel), pitch = Math.asin(cl(f.y, -1, 1)), bank = Math.atan2(l.y, u.y), I = this.I, thr = c.motor || Math.max(0, c.acel);
    const em = (F, p) => b.applyImpulseAtPoint(mul(F, dt), mundoP(b, p), true), torque = t => b.applyTorqueImpulse(mul(gira(q, t), dt), true); this.alt = alt; this.vy = vel.y;
    if (this.tr !== this.trA) { const a = this.trA; this.trA += cl(this.tr - this.trA, -dt * .8, dt * .8); if ((a > .4) !== (this.trA > .4)) this.rodas(); }
    { const r = v3(); for (const k of ['x', 'y', 'z']) r[k] = -.5 * rho * (this.CdA[k] + (k === 'z' ? this.pecas.filter(p => p.preso && p.P.trem).length * .07 * (1 - this.trA) : 0)) * vl[k] * Math.abs(vl[k]); em(gira(q, r), com); } // arrasto do corpo
    let gasto = 0; const lib = k => { const kw = this.kwDe(k), fs = this.rd.c.get(k); gasto += kw; return [kw, fs && fs[0] ? fs[0].r : null]; };
    /* hélices que puxam */
    for (const k of this.hels) { const [kw, r] = lib(k), V = dot(vl, k.d), H = helice(0, k.P.D, kw, r, false, V, rho), al = kw ? H.n * (.25 + .75 * Math.sqrt(thr)) : 0; k.n += (al - k.n) * Math.min(1, dt * 1.6); const T = Math.min(H.Tp * Math.max(.02, thr), pas(k.P.D, k.n, false, V, rho)) * (kw ? 1 : 0) * (1 - k.dano * .6); k.vi = Math.sqrt(T / (2 * rho * H.A)); k.T = T; em(gira(q, mul(k.d, T)), k.c); if (k.n > 3) torque(mul(k.d, -k.sg * T * (Math.max(0, V) + k.vi) / (6.28 * k.n))); }
    /* rotores que sustentam */
    const m = this.massa(), kp = 7, kd = 5; let cap = 0, ctlx = 0, ctlz = 0;
    if (this.rots.length) {
      const chao = Math.abs(vel.y) < .25 && sp < 1.5; this.tq = this.ligado && c.sobe < 0 && chao ? (this.tq || 0) + dt : 0; if (this.tq > .7) { this.ligado = false; this.iz = 0; }
      let Tc = 0, Q = 0, Qa = 0, raio = 0; const mx = this.rots.reduce((s, k) => s + k.c.x, 0) / this.rots.length, mz = this.rots.reduce((s, k) => s + k.c.z, 0) / this.rots.length;
      for (const k of this.rots) { const [kw, r] = lib(k), V = Math.max(0, dot(vl, k.d)), H = helice(0, k.P.D, kw, r, true, V, rho); k.n += ((kw ? H.n : 0) - k.n) * Math.min(1, dt * .9); k.vi = H.vi; k.cap = kw ? Math.min(H.Tp, pas(k.P.D, k.n, true, V, rho)) * (1 - k.dano * .6) : 0; Tc += k.cap; }
      const ev = c.sobe * (c.sobe > 0 ? 6 : 4) - vel.y; if (this.ligado && !(chao && c.sobe <= 0)) this.iz = cl(this.iz + ev * dt * .9, -3, 9); const quer = this.ligado ? m * Math.max(0, G + cl(ev * 2.4, -6, 6) + this.iz) / Math.max(.55, u.y) : 0, g = Tc ? Math.min(1, quer / Tc) : 0; this.sobra = Tc / (m * G); let ff = v3();
      for (const k of this.rots) { const T = k.T = k.cap * g; em(gira(q, mul(k.d, T)), k.c); const d = sub(k.c, com); ff = add(ff, cross(d, v3(0, T, 0))); const qq = k.n > 1 ? T * (Math.max(0, vl.y) + Math.sqrt(T / (2 * rho * Math.PI * k.P.D ** 2 / 4)) + 1) / .7 / (6.28 * k.n) : 0; Q -= k.sg * qq; Qa += qq; cap += T * (.06 * k.P.D + .2 * Math.max(0, d.y)) + T * .6 * Math.hypot(k.c.x - mx, k.c.z - mz); }
      const frente = dot(vel, v3(f.x, 0, f.z)), lado = dot(vel, v3(l.x, 0, l.z)), pd = c.py ? -c.py * .34 : cl(frente * .035, -.22, .22), bd = c.px * .22 * cl(frente / 8, 0, 1) + cl(lado * .035, -.2, .2);
      ctlx = -I.x * (kp * (pd - pitch) + kd * wl.x) - ff.x; ctlz = I.z * (kp * (bd - bank) - kd * wl.z) - ff.z; const mg = Math.hypot(ctlx, ctlz), lim = mg > cap ? cap / mg : 1; this.tT = mg > cap * 1.1 && this.ligado && c.sobe >= 0 ? (this.tT || 0) + dt : 0; this.torto = this.tT > 1.5; torque(v3(ctlx * lim, 0, ctlz * lim));
      let cy = this.rots.length > 1 && this.rots.some(k => k.sg !== this.rots[0].sg) ? Qa * .6 + cap * .15 : 0; for (const k of this.caudas) { const [kw, r] = lib(k), H = helice(0, k.P.D, kw, r, false, 0, rho); k.n += ((kw ? H.n : 0) - k.n) * Math.min(1, dt * 4); cy += Math.min(H.Tp, pas(k.P.D, k.n, false, 0, rho)) * Math.abs(k.c.z - com.z); } const rm = Math.atan2(f.x, f.z); if (c.px || this.rumo == null || !this.ligado) this.rumo = rm; if (u.y > .3) torque(v3(0, Q + cl(I.y * 3.2 * (-c.px * 1.3 - wl.y + (c.px || !this.ligado ? 0 : cl(Math.atan2(Math.sin(this.rumo - rm), Math.cos(this.rumo - rm)) * 1.4, -.9, .9))) - Q, -cy, cy), 0));
    }
    /* motor de foguete, com bocal que se inclina para equilibrar */
    let te = this.tqs.reduce((s, k) => s + k.comb, 0); this.fogo = 0; for (const k of this.mfs) { if (!this.rd.c.has(k) || !(c.motor > 0) || te <= 0) continue; const T = k.P.mf * c.motor * (1 - k.dano * .5), g = T / 2900 * dt; for (const t of this.tqs) t.comb = Math.max(0, t.comb - g * t.comb / te); this.fogo += T; em(gira(q, mul(k.d, T)), k.c); M.ouve('fogo', { p: mundoP(b, add(k.c, mul(k.d, -.6))), d: gira(q, mul(k.d, -14)), g: c.motor });
      if (k.d.y > .9) { const a = Math.abs(k.c.y - com.y) * T * .16, ff = cross(sub(k.c, com), v3(0, T, 0)); torque(v3(cl(-I.x * (3 * (-c.py * .3 - pitch) + 3.4 * wl.x) - ff.x, -a, a), cl(I.y * 1.5 * (-c.px * .4 - wl.y), -900, 900), cl(I.z * (3 * (c.px * .3 - bank) - 3.4 * wl.z) - ff.z, -a, a))); } }
    if (this.fogo && (this.tm = (this.tm || 0) + dt) > .25) { this.tm = 0; for (const t of this.tqs) t.col.setMass(t.P.m + t.comb); b.recomputeMassPropertiesFromColliders(); this.com = { ...b.localCom() }; }
    /* asas e lemes */
    if (this.sup.length) {
      const V = Math.max(6, Math.abs(vl.z)), ga = cl(26 / V, .25, 1.6); let ail = c.px, pr = -c.py, le = -c.px * .35;
      if (this.assist && this.temAsa) { const solo = this.R && this.vc && this.R.some((k, i) => this.vc.wheelIsInContact(i)); const pd = c.py ? -c.py * .42 : solo ? pitch : cl(.05 - vel.y * .035, -.16, .2), e = 2 * (pd - pitch) + wl.x; if (!solo) this.ie = cl(this.ie + e * dt * .8, -.8, .8); else this.ie *= .98; pr = (e * 1.1 + Math.abs(Math.sin(bank)) * .25) * ga + this.ie - Math.max(0, (this.alfa || 0) - .19) * 7; ail = (2.4 * (c.px * .8 - bank) - wl.z) * .55 * ga; le = -c.px * .3 + (vl.x / V) * -.6 - wl.y * .3 * ga + (solo ? -c.px * .5 : 0); }
      this.alfa = 0; let ns = 0; for (const k of this.sup) {
        const lm = k.P.sup === 'leme', n0 = lm ? v3(1, 0, 0) : v3(0, 1, 0), at = add(k.c, v3(0, 0, k.P.t[2] * C * .25)), r = sub(at, com), v = add(vl, cross(wl, r)); for (const h of this.hels) if (h.d.z > .9 && Math.abs(h.c.x - k.c.x) < h.P.D * .5 + k.t[0] * C * .4 && Math.abs(h.c.y - k.c.y) < h.P.D && h.c.z > k.c.z) v.z += h.vi * (Math.abs(k.c.x) < h.P.D * .7 ? 1.4 : .4);
        const s2 = dot(v, v); let d = 0; if (k.P.sup === 'ail') d = ail * Math.sign(k.c.x); else if (k.P.sup === 'prof') d = pr * Math.sign(k.c.z - com.z || 1); else if (lm) d = le * Math.sign(k.c.z - com.z || 1); d = cl(d, -1, 1) * .42; k.def += (d - k.def) * Math.min(1, dt * 12); if (s2 < 1) continue;
        const vn = dot(v, n0), pl = Math.sqrt(Math.max(1e-6, s2 - vn * vn)), al = Math.atan2(-vn, pl), a = asa(al, k.def, v.z > 0 ? k.P.camb : 0), Q = .5 * rho * s2 * k.P.S * (1 - k.dano * .7), vh = mul(v, 1 / Math.sqrt(s2)); let ld = sub(n0, mul(vh, dot(n0, vh))); ld = mul(ld, 1 / Math.max(.05, len(ld))); const F = add(mul(ld, Q * a.cl), mul(vh, -Q * a.cd)); em(gira(q, F), at); if (!lm && k.P.camb > 0) { this.alfa += al; ns++; if (a.estol && s2 > 80 && vel.y < -1) this.estol = M.t; }
        if (len(F) > k.P.lim * 1000 && M.t > this.macaco + 1) { this.quebra = k; }
      } this.alfa /= ns || 1; if (this.quebra) { const k = this.quebra; this.quebra = null; if (k.preso) { this.solta(k); return; } }
    }
    for (const k of this.pecas) if (k.P.para && k.preso) { k.ab = cl((k.ab || 0) + (c.para ? dt * 1.2 : -1), 0, 1); if (k.ab > 0 && sp > .5) { const v = b.velocityAtPoint(mundoP(b, k.c)), s = len(v); em(mul(v, -Math.min(45e3, .5 * rho * 46 * k.ab ** 2 * s * s) / Math.max(.1, s)), k.c); } }
    for (const [s] of this.pesos) if (s.P.bat && gasto) s.bat = Math.max(0, s.bat - Math.min(gasto, s.P.kw) * dt / (s.P.bat * 3600)); if (gasto && this.fios.length) for (const k of this.pecas) if (k.P.bat && k.preso && this.pecas.some(z => z.preso && z.P.kw && !z.P.bat)) k.bat = Math.min(1, k.bat + dt / 240);
    /* pás que batem em algo fixo quebram */
    if (((M.t * 60) | 0) % 6 === 0) for (const k of [...this.rots, ...this.hels, ...this.caudas]) if (k.n > 3 && k.preso && M.t > this.macaco + 1) { const R = M.R, qd = qmul(q, qmul(k.q, VIRA[4])); if (M.w.intersectionWithShape(mundoP(b, add(k.c, mul(k.d, k.P.ax === 1 ? k.t[1] * C * .4 : .1))), qd, new R.Cylinder(.04, k.P.D * .46), R.QueryFilterFlags.ONLY_FIXED)) { const p = mundoP(b, k.c); if (M.cb) for (const a of M.cb.arvores) if (!a.queimada && Math.hypot(a.p.x - p.x, a.p.z - p.z) < k.P.D * .5 + .7) M.cb.golpeArv(a, .55, sub(a.p, p), 'meio'); this.solta(k); for (let i = 0; i < 6; i++) M.frag('tabua', [k.P.D * .22, .05, .16], 3, p, QI, v3((Math.random() - .5) * 16, 3 + Math.random() * 7, (Math.random() - .5) * 16), v3(9, 9, 9)); return; } }
  }
  /* ----- gancho com cabo ----- */
  get gan() { return this.pecas.find(k => k.preso && k.P.gancho); }
  cabo() { const k = this.gan; if (!k) return null; if (k.cb) { this.solteCabo(k); return 'soltou'; } const p = mundoP(k.ent.body, k.c); let m = null, md = 7; for (const e of this.M.ents) if (e.tipo === 'carga') { const d = len(sub(e.body.translation(), p)); if (d < md) { md = d; m = e; } } if (!m) return 'longe'; const D = CARGAS[m.carga], h = D.t ? D.t[1] / 2 : D.cil ? D.cil[0] : D.pedra * .85; k.po = v3(0, h, 0); k.cb = this.M.w.createImpulseJoint(this.M.R.JointData.rope(Math.max(4.5, md), k.c, k.po), k.ent.body, m.body, true); k.peso = m; return 'pegou'; }
  solteCabo(k) { if (k.cb) { if (k.cb.isValid()) this.M.w.removeImpulseJoint(k.cb, true); k.cb = null; k.peso = null; } }
  massa() { let m = this.chassi.body.mass(); for (const k of this.pecas) if (k.preso && k.es) for (const e of k.es) m += e.body.mass(); for (const e of this.mem.values()) if (e.body.isValid()) m += e.body.mass(); return m; }

  /* ----- quebra e conserto ----- */
  golpe(k, f, fundo = 0) { k.pan = Math.max(k.pan || 0, Math.min(1.2, f / Math.min(4000, k.P.r)));
    if (!k.preso || this.M.t < this.macaco + 1) return; const r = k.P.amort ? k.P.r * (k.sorte ??= .85 + Math.random() * .9) : k.P.r; if (f < r * .4) return; { const a = k.dano; k.dano = f < r ? Math.max(a, Math.min(.7, a + (f / r - .3) * .4)) : Math.min(1, a + (f / r - .3) * .45); if (k.dano !== a) k.ent.rev++; } // pancada pequena só amassa
    if (f > r * .6 && fundo < 2) for (const z of this.viz.get(k)) this.golpe(z, k.P.amort ? Math.max(0, f - k.P.r * 1.6) * .75 : f * (k.P.vid ? .12 : .45), k.P.amort ? fundo : fundo + 1); if (!k.raiz && k.preso && (f > r || k.dano >= 1)) this.solta(k);
  }
  solta(k) { const pc = new Map(), pose = new Map(); for (const x of this.pecas) if (x.preso) { if (!pc.has(x.ent)) pc.set(x.ent, { p: { ...x.ent.body.translation() }, q: { ...x.ent.body.rotation() } }); pose.set(x, pc.get(x.ent)); } this.larga(k); // tudo que ficou sem ligação com a cabine cai junto, em blocos
    const vivos = this.pecas.filter(x => x.preso), raiz = this.pecas.find(x => x.raiz), ok = new Set([raiz]), fl = [raiz]; while (fl.length) for (const z of this.viz.get(fl.pop())) if (z.preso && !ok.has(z)) { ok.add(z); fl.push(z); }
    const grupos = [[k]]; const resto = new Set(vivos.filter(x => !ok.has(x))); while (resto.size) { const g = [], f = [resto.values().next().value]; resto.delete(f[0]); while (f.length) { const a = f.pop(); g.push(a); for (const z of this.viz.get(a)) if (resto.has(z)) { resto.delete(z); f.push(z); } } g.forEach(x => this.larga(x)); grupos.push(g); }
    if (k.P.vid && grupos[0][0] === k) { grupos.shift(); const cv = pose.get(k), pv = add(cv.p, gira(cv.q, k.c)), t9 = tam(k.x).map(v => v * C); for (let i = 0; i < 9; i++) this.M.frag('vidro', [.1 + Math.random() * .22, .1 + Math.random() * .22, .03], .8, add(pv, v3((Math.random() - .5) * t9[0], (Math.random() - .5) * t9[1], (Math.random() - .5) * t9[2])), QI, add(this.chassi.body.linvel(), v3((Math.random() - .5) * 4, Math.random() * 2, (Math.random() - .5) * 4)), v3(Math.random() * 9, Math.random() * 9, 4)); this.M.ouve('vidro', { p: pv, k }); }
    const cb = this.chassi.body, w = cb.angvel(), por = []; for (const g of grupos) { const m = new Map(); for (const x of g) { const c = pose.get(x); if (!m.has(c)) m.set(c, []); m.get(c).push(x); } for (const [c, l] of m) por.push([c, l]); }
    for (const [ps, g] of por) { const { p, q } = ps; const m = add(p, gira(q, g[0].c)), e = this.M.ent({ tipo: 'destroco', v: this, pecas: new Set(), body: this.M.corpo(p, q) }); g.forEach(x => this.colidePeca(x, e, G_FORA)); const vv = cb.velocityAtPoint(m); e.body.recomputeMassPropertiesFromColliders(); e.body.setLinvel(v3(vv.x + (Math.random() - .5) * 1.5, vv.y + 1 + Math.random(), vv.z + (Math.random() - .5) * 1.5), true); e.body.setAngvel(v3(w.x + Math.random() - .5, w.y + Math.random() - .5, w.z + Math.random() - .5), true); }
    this.rodas(); this.M.ouve('soltou', { v: this, k, n: grupos.reduce((s, g) => s + g.length, 0) + (k.P.vid ? 1 : 0), p: mundoP(cb, k.c) });
  }
  larga(k) { if (k.gran && k.gran.q > 1) { this.M.ouve('derrama', { k, kg: k.gran.q, tudo: 1, p: mundoP(this.chassi.body, k.c) }); k.gran.perdeu = (k.gran.perdeu || 0) + k.gran.q; k.gran.q = k.gran.alvo = 0; } k.preso = false; this.sujo = true; k.n = 0; if (k.P.gancho) this.solteCabo(k); if (k.P.cabo) AR.tiraCabo(this, k); if (k.P.garra) this.solteGarra(k); if (k.P.art) AR.soltaJunta(this, k); if (k.areia && k.areia.q > 1) { AR.despeja(this.M, mundoP(k.ent.body, k.c), k.areia.q, k.areia.tipo, k); k.areia.q = 0; } if (k.colA && k.colA.isValid()) this.M.w.removeCollider(k.colA, true); k.colA = null; this.tiraCols(k); k.ent.pecas.delete(k); k.ent.rev++; if (k.ent.tipo === 'membro' && !k.ent.pecas.size) { this.mem.delete(k.ent.g); for (const x of this.arts || []) if (x.placa === k.ent) { x.jt = null; x.placa = null; } this.M.tira(k.ent); } if (k.P.engate) this.desengata(); if (k.js) { this.solteGarra(k); k.js.forEach((j, i) => { if (i === 0 && j.isValid()) this.M.w.removeImpulseJoint(j, true); }); k.solta = k.es; for (const e of k.es) for (let i = 0; i < e.body.numColliders(); i++) e.body.collider(i).setCollisionGroups(G_FORA); k.js = k.es = null; } }
  tiraCols(k) { for (const c of [k.col, ...(k.cols2 || [])]) if (c && c.isValid()) { this.M.dono.delete(c.handle); this.M.w.removeCollider(c, true); } k.cols2 = null; }
  get faltam() { return this.pecas.filter(k => !k.preso).length; }
  get dano() { return this.pecas.reduce((s, k) => s + (k.preso ? k.dano : 1), 0) / this.pecas.length; }
  conserta() { // o macaco levanta e segura o veículo enquanto conserta
    if (this.faltam && !(this.M.t < this.macaco)) { this.desvira(.55); this.vaga(); } if (this.faltam || this.M.t < this.macaco) this.macaco = this.M.t + .35;
    // uma peça por vez: volta a que encosta em algo já preso; depois desamassa
    const k = this.pecas.find(x => !x.preso && this.viz.get(x).some(z => z.preso)) ;
    if (k) { if (k.solta) { k.solta.forEach(e => this.M.tira(e)); k.solta = null; } const e = k.ent; if (e.body.isValid()) this.tiraCols(k); e.pecas.delete(k); e.rev++; if (!e.pecas.size) this.M.tira(e); k.dano = 0; if (k.agua) { k.agua.furo = 0; if (k.agua.q < k.agua.max * .5) k.agua.q = k.agua.max; } k.murcha = k.aro = k.cinza = false; k.ar = 1; k.vaza = 0; k.press = k.calor = 0; if (this.M.cb) this.M.cb.fogos.delete(k); k.comb = k.P.comb || 0; k.bat = 1; this.prende(k); if (k.P.roda) this.rodas(); return k; }
    const d = this.pecas.find(x => x.dano > 0 || x.murcha || x.agua && x.agua.furo); if (d) { d.dano = 0; if (d.P.gasN) d.gasN = d.P.gasN; if (d.P.vap) d.vap = d.P.vap; d.ent.rev++; d.press = d.calor = 0; if (this.M.cb) this.M.cb.fogos.delete(d); if (d.murcha) { d.murcha = d.aro = false; d.ar = 1; d.vaza = 0; this.rodas(); } if (d.agua) { d.agua.furo = 0; if (d.agua.q < d.agua.max * .5) { d.agua.q = d.agua.max; d.col.setMass(d.agua.casca + d.agua.q); } } return d; } return null;
  }
  corpos() { const r = [this.chassi.body]; for (const k of this.pecas) { if (k.es) r.push(...k.es.map(e => e.body)); if (k.gc && k.gc.body.isValid()) r.push(k.gc.body); } for (const e of this.mem.values()) if (e.body.isValid()) r.push(e.body); if (this.rebo) r.push(...this.rebo.corpos()); return r; }
  desvira(sobe = 1.3) { const b = this.chassi.body, p0 = { ...b.translation() }, q0 = b.rotation(), f = gira(q0, v3(0, 0, 1)), qn = qY(Math.atan2(f.x, f.z)), dq = qmul(qn, conj(q0)), p1 = add(p0, v3(0, sobe, 0)); for (const x of this.corpos()) { const t = x.translation(), r = x.rotation(); x.setTranslation(add(p1, gira(dq, sub(t, p0))), true); x.setRotation(qmul(dq, r), true); x.setLinvel(v3(), true); x.setAngvel(v3(), true); } }

  vaga() { // sai de dentro de paredes: recua até a caixa do veículo caber, sem encostar em nada fixo
    const R = this.M.R, lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const k of this.pecas) if (!k.P.roda && !k.P.S) { const { a, b } = caixa(k.x); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i] * C); hi[i] = Math.max(hi[i], b[i] * C); } }
    const forma = new R.Cuboid((hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2), c = v3((hi[0] + lo[0]) / 2, (hi[1] + lo[1]) / 2, (hi[2] + lo[2]) / 2), b = this.chassi.body, q = b.rotation(), p0 = { ...b.translation() };
    const h = this.M.w.castRay(new R.Ray(v3(p0.x, p0.y + 1, p0.z), v3(0, -1, 0)), 80, true, R.QueryFilterFlags.ONLY_FIXED), dy = h ? p0.y + 1 - (h.timeOfImpact ?? h.toi) - Math.min(...this.ficha.p.map(k => k[2])) * C + .45 - p0.y : 0; // desce até o chão se a batida jogou para o alto
    for (let i = 0; i < 40; i++) for (const s of [-1, 1]) { const o = gira(q, v3(0, 0, s * i * .4)); o.y += i * .04 + dy; const p = add(add(p0, o), gira(q, c)); if (this.M.w.intersectionWithShape(p, q, forma, R.QueryFilterFlags.ONLY_FIXED)) continue; for (const x of this.corpos()) x.setTranslation(add(x.translation(), o), true); return; }
  }

  /* ----- engate e garra ----- */
  engata(r) { const k = this.pecas.find(x => x.preso && x.P.engate); if (!k || this.rebo) return false; const zs = r.pecas.filter(x => x.preso).map(x => ({ x, z: x.c.z + x.P.t[2] * C / 2 })).sort((a, b) => b.z - a.z)[0]; this.pa = v3(k.c.x, k.c.y, k.c.z - .3); this.pb = v3(zs.x.c.x, zs.x.c.y, zs.z + .1);
    const b = this.chassi.body, q = b.rotation(), alvo = sub(mundoP(b, this.pa), gira(q, this.pb)), rb = r.chassi.body, p0 = { ...rb.translation() }, dq = qmul(q, conj(rb.rotation())); for (const x of r.corpos()) { const t = x.translation(); x.setRotation(qmul(dq, x.rotation()), true); x.setTranslation(add(alvo, gira(dq, sub(t, p0))), true); x.setLinvel(b.linvel(), true); x.setAngvel(v3(), true); }
    this.pin = this.M.w.createImpulseJoint(this.M.R.JointData.spherical(this.pa, this.pb), b, rb, true); this.rebo = r; return true; }
  desengata() { if (this.pin) { if (this.pin.isValid()) this.M.w.removeImpulseJoint(this.pin, true); this.pin = null; if (this.rebo) this.rebo.ctl.freio = 1; this.rebo = null; this.M.ouve('desengatou', {}); } }
  get pas() { return this.pecas.find(k => k.preso && k.P.acao === 'pa' && k.js); }
  boca(k) { return mundoP(k.es[1].body, v3(k.c.x, k.cx.y - .1, k.cx.zf + k.cx.L + .7)); }
  garra() { const k = this.pas; if (!k) return null; if (k.garra) { this.solteGarra(k); return 'soltou'; } const p = this.boca(k); let m = null, md = 1.7; for (const e of this.M.ents) if (e.tipo === 'carga') { const d = len(sub(e.body.translation(), p)); if (d < md) { md = d; m = e; } } if (!m) return 'longe';
    const a = k.es[1].body, b = m.body, D = CARGAS[m.carga], hz = D.t ? D.t[2] / 2 : D.cil ? D.cil[0] : D.pedra, hy = D.t ? D.t[1] / 2 : D.cil ? D.cil[0] : D.pedra * .85, no = v3(k.c.x, k.cx.y - .46 + hy, k.cx.zf + k.cx.L + .1 + hz); // a garra puxa a carga para dentro da pá
    b.setTranslation(mundoP(a, no), true); b.setRotation(a.rotation(), true); b.setLinvel(a.linvel(), true); b.setAngvel(v3(), true); k.garra = this.M.w.createImpulseJoint(this.M.R.JointData.fixed(no, QI, v3(), QI), a, b, true); k.garra.setContactsEnabled(false); k.peso = m; return 'pegou'; }
  solteGarra(k) { if (k.garra) { if (k.garra.isValid()) this.M.w.removeImpulseJoint(k.garra, true); k.garra = null; k.peso = null; } }
  cacambas() { return this.pecas.filter(k => k.preso && k.js && k.P.acao === 'cacamba'); }
  cargaKg() { let s = 0; for (const k of this.cacambas()) { const b = k.es[0].body, X = k.cx; for (const e of this.M.ents) if (e.tipo === 'carga') { const l = local(b, e.body.translation()); if (Math.abs(l.x - X.c.x) < X.W / 2 && Math.abs(l.z - X.c.z) < X.L / 2 && l.y > X.y0 && l.y < X.y0 + 3) s += e.body.mass(); } } const p = this.pas; if (p && p.peso) s += p.peso.body.mass(); const gn = this.gan; if (gn && gn.peso) s += gn.peso.body.mass(); s += AR.kgAreia(this); for (const k of this.pecas) if (k.peso && (k.P.garra || k.P.cabo) && k.peso.body.isValid()) s += k.peso.body.mass(); for (const k of this.pecas) if (k.preso && k.agua) s += k.agua.q; if (this.rebo) s += this.rebo.cargaKg(); return s; }
  some() { this.desengata(); for (const e of this.mem.values()) this.M.tira(e); this.mem.clear(); for (const k of this.pecas) { if (k.P.cabo) AR.tiraCabo(this, k); else this.solteCabo(k); if (k.garra && !k.es) this.solteGarra(k); if (k.es) { this.solteGarra(k); k.es.forEach(e => this.M.tira(e)); } if (k.solta) k.solta.forEach(e => this.M.tira(e)); if (k.ent !== this.chassi && this.M.ents.has(k.ent)) this.M.tira(k.ent); } if (this.vc) { this.vc.free(); this.vc = null; } this.M.tira(this.chassi); }
}
export { mundoP, local };
