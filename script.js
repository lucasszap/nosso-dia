const FOTOS_GALERIA = ["medias/formatura.jpg", "medias/20250928_013652.jpg", "medias/ralouiin.jpg"];
const FOTO_CIMA = "medias/junina26.jpg";
const FOTO_BAIXO = "medias/junina11.jpg";
const PAUSA = 1.5;
const SENTIDO = 1;

const BORDO = '#6d1a36';

function criarFoto(src, w, h, rotulo, fundo, texto) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.fillStyle = fundo;
  x.fillRect(0, 0, w, h);
  x.strokeStyle = BORDO;
  x.lineWidth = 4;
  x.strokeRect(2, 2, w - 4, h - 4);
  x.fillStyle = texto;
  x.font = `${w * .09}px Georgia, serif`;
  x.textAlign = 'center';
  x.fillText(rotulo, w / 2, h / 2);
  if (src) {
    const img = new Image();
    img.onload = () => {
      const s = Math.max(w / img.width, h / img.height);
      x.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
      if (c.aoCarregar) c.aoCarregar();
    };
    img.src = src;
  }
  return c;
}

const caixa = document.getElementById('caixa');
const revelado = document.getElementById('revelado');
let aberto = false;
let origem = '50% 50%';
caixa.addEventListener('click', e => {
  aberto = !aberto;
  if (aberto) {
    const r = caixa.getBoundingClientRect();
    origem = e.detail ? `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%` : '50% 50%';
  }
  revelado.style.clipPath = `circle(${aberto ? 150 : 0}% at ${origem})`;
});

const PW = 300, PH = 400, LADO = 6;
const botao = document.createElement('button');
botao.className = 'foto';
botao.setAttribute('aria-label', 'Próxima foto');
const tela = document.createElement('canvas');
tela.width = PW * 2;
tela.height = PH * 1.75;
botao.appendChild(tela);
document.getElementById('galeria').appendChild(botao);
const gc = tela.getContext('2d');

const CORES = [['#f5ecef', BORDO], [BORDO, '#ffffff'], ['#d9bcc5', BORDO]];
let atual = 0, tempo = -PAUSA, redesenhar = true;
const fotos = FOTOS_GALERIA.map((src, i) => {
  const foto = criarFoto(src, PW, PH, 'Foto ' + (i + 1), ...CORES[i % CORES.length]);
  foto.aoCarregar = () => redesenhar = true;
  return foto;
});

const pedacos = [];
for (let y = 0; y < PH; y += LADO) for (let x = 0; x < PW; x += LADO) {
  pedacos.push({
    x, y,
    atraso: x / PW + Math.random() * .25,
    vx: 60 + Math.random() * 180,
    vy: -180 + Math.random() * 220,
    fase: Math.random() * 6.28
  });
}
botao.addEventListener('click', () => { if (tempo < 0) tempo = 0; });

function desenharGaleria(dt, visivel) {
  if (!visivel) {
    if (atual !== 0 || tempo !== -PAUSA) redesenhar = true;
    atual = 0;
    tempo = -PAUSA;
  } else {
    tempo += tempo < 0 ? dt : dt * .9;
  }
  if (tempo >= 2) {
    atual = (atual + 1) % fotos.length;
    tempo = -PAUSA;
    redesenhar = true;
  }
  if (tempo <= 0 && !redesenhar) return;
  redesenhar = false;

  const ox = PW * .5, oy = PH * .375;
  gc.clearRect(0, 0, PW * 2, PH * 1.75);
  if (tempo <= 0) {
    gc.drawImage(fotos[atual], ox, oy);
    return;
  }

  gc.drawImage(fotos[(atual + 1) % fotos.length], ox, oy);
  for (const p of pedacos) {
    const a = Math.max(0, Math.min(1, (tempo - p.atraso) / .75));
    if (a === 1) continue;
    const e = a * a, s = LADO * (1 - a * .7);
    gc.globalAlpha = 1 - a;
    gc.drawImage(fotos[atual], p.x, p.y, LADO, LADO,
      ox + p.x + p.vx * e + Math.sin(p.fase + a * 8) * 12 * a,
      oy + p.y + p.vy * e, s, s);
  }
  gc.globalAlpha = 1;
}

const liq = document.getElementById('liquido');
const lc = liq.getContext('2d');
const LW = liq.width, LH = liq.height;
const cima = criarFoto(FOTO_CIMA, LW, LH, 'Foto de cima', '#ffffff', BORDO);
const baixo = criarFoto(FOTO_BAIXO, LW, LH, 'Foto de baixo', BORDO, '#ffffff');
const mascara = document.createElement('canvas');
mascara.width = LW;
mascara.height = LH;
const mc = mascara.getContext('2d');
const alvo = { x: LW / 2, y: LH / 2 };
const rastro = Array.from({ length: 18 }, () => ({ ...alvo }));
let forca = 0, dentro = false;

function apontar(e) {
  const r = liq.getBoundingClientRect();
  alvo.x = (e.clientX - r.left) / r.width * LW;
  alvo.y = (e.clientY - r.top) / r.height * LH;
  if (!dentro && forca < .05) rastro.forEach(p => Object.assign(p, alvo));
  dentro = true;
}
liq.addEventListener('pointermove', apontar);
liq.addEventListener('pointerdown', apontar);
['pointerleave', 'pointercancel'].forEach(n => liq.addEventListener(n, () => dentro = false));

function desenharLiquido(agora, passo) {
  forca += ((dentro ? 1 : 0) - forca) * Math.min(1, .08 * passo);
  const k = 1 - Math.pow(.68, passo);
  rastro.forEach((p, i) => {
    const guia = i ? rastro[i - 1] : alvo;
    p.x += (guia.x - p.x) * k;
    p.y += (guia.y - p.y) * k;
  });
  lc.drawImage(cima, 0, 0);
  if (forca < .01) return;

  mc.globalCompositeOperation = 'source-over';
  mc.clearRect(0, 0, LW, LH);
  mc.beginPath();
  rastro.forEach((p, i) => {
    const raio = 130 * forca * (1 - i / rastro.length);
    for (let n = 0; n <= 40; n++) {
      const a = n / 40 * Math.PI * 2;
      const r = raio * (1 + .11 * Math.sin(a * 3 + agora * .004 + i * .4) + .07 * Math.sin(a * 5 - agora * .003));
      const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      n ? mc.lineTo(x, y) : mc.moveTo(x, y);
    }
    mc.closePath();
  });
  mc.fill();
  mc.globalCompositeOperation = 'source-in';
  mc.drawImage(baixo, 0, 0);
  lc.drawImage(mascara, 0, 0);
}

const palco = document.getElementById('palco');
const setores = [...document.querySelectorAll('.setor')];
const passos = [...document.querySelectorAll('.passo')];
const DIST = 1800;

const molduras = [.5, 1.5, 2.5].map(pos => {
  const el = document.createElement('div');
  el.className = 'moldura';
  palco.prepend(el);
  return { el, pos };
});

const pontos = setores.map((_, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Ir para o setor ' + (i + 1));
  b.onclick = () => passos[i].scrollIntoView({ behavior: 'smooth' });
  document.getElementById('nav').appendChild(b);
  return b;
});

function posicionar(el, z, opacidade) {
  el.style.transform = `translateZ(${Math.min(z, 900)}px)`;
  el.style.opacity = opacidade;
  el.style.visibility = opacidade > 0 ? 'visible' : 'hidden';
}

let camera = 0, antes = performance.now();
function animar(agora) {
  const dt = Math.max(0, Math.min((agora - antes) / 1000, .05));
  antes = agora;
  const destino = scrollY / (passos[0].offsetHeight || 1);
  camera += (destino - camera) * Math.min(1, dt * 7);
  if (Math.abs(destino - camera) < .001) camera = destino;

  setores.forEach((s, i) => {
    const d = camera - i;
    const z = SENTIDO * d * DIST;
    const op = z > 0 ? 1 - z / 700 : 1 + z / DIST * 1.15;
    posicionar(s, z, Math.max(0, Math.min(1, op)));
    const ativo = Math.abs(d) < .15;
    s.classList.toggle('ativo', ativo);
    s.inert = !ativo;
    pontos[i].classList.toggle('on', Math.round(camera) === i);
  });
  molduras.forEach(m => {
    const d = camera - m.pos;
    const z = SENTIDO * d * DIST;
    posicionar(m.el, z, z > 700 ? 0 : Math.max(0, .3 - Math.abs(d) * .15));
  });

  desenharGaleria(dt, Math.abs(camera - 1) < .15);
  desenharLiquido(agora, dt * 60);
  requestAnimationFrame(animar);
}
requestAnimationFrame(animar);

const FLORES = [
  [2, 5, 300, .9],  [13, 3, 130, .45], [3, 24, 100, .3],
  [98, 95, 340, .9], [86, 98, 150, .45], [97, 74, 110, .3],
  [95, 8, 190, .22], [5, 92, 210, .22],
  [11, 55, 70, .18], [90, 36, 80, .18], [24, 94, 60, .25], [76, 6, 60, .25]
];

const emVolta = (qtd, giro, forma) =>
  Array.from({ length: qtd }, (_, i) => `<g transform="rotate(${giro + i * 360 / qtd})">${forma}</g>`).join('');

const DESENHO =
  emVolta(8, 0,    '<path d="M0 0C-24-18-27-48 0-60C27-48 24-18 0 0Z" opacity=".55"/>') +
  emVolta(6, 22.5, '<path d="M0 0C-19-12-22-34-7-41L0-36L7-41C22-34 19-12 0 0Z" opacity=".8"/>') +
  '<circle r="11"/>' +
  emVolta(8, 0,    '<circle cy="-7" r="2" fill="#fff"/>');

const fundo = document.createElement('div');
fundo.id = 'flores';
fundo.setAttribute('aria-hidden', 'true');
fundo.innerHTML = FLORES.map(([x, y, t, op], i) =>
  `<svg class="flor" viewBox="-70 -70 140 140" width="${t}" height="${t}" style="left:${x}%;top:${y}%;opacity:${op}">
     <g style="animation-delay:-${i * 1.3}s">${DESENHO}</g>
   </svg>`).join('');
document.body.prepend(fundo);
