// KAKAU SHAPE 90 — V1.0
'use strict';

const VERSAO = '1.0.0';
const CHAVE = 'kakau90';
const SCHEMA = 1;
const APP_ID = 'kakau-shape-90';

// ---------- Estado e armazenamento ----------
let S;
let armazenamentoOk = true;
const ui = { aba: 'hoje', data: null };

function padrao() {
  return {
    app: APP_ID, schema: SCHEMA, criadoEm: new Date().toISOString(),
    fase: 1, faseHist: [], corridaNivel: 0, cordaNivel: 0, descargaManual: null,
    config: { dorHabitual: 2, kcalMin: 2100, kcalMax: 2250, protMin: 150, protMax: 165, aguaMeta: 3000, som: true },
    dias: {}, criterios: {}, favoritos: [], timer: null, ultimoBackup: null,
  };
}

function migrar(d) {
  const p = padrao();
  const r = Object.assign(p, d || {});
  r.config = Object.assign(padrao().config, (d && d.config) || {});
  if (!r.dias || typeof r.dias !== 'object') r.dias = {};
  if (!r.criterios || typeof r.criterios !== 'object') r.criterios = {};
  if (!Array.isArray(r.favoritos)) r.favoritos = [];
  if (!Array.isArray(r.faseHist)) r.faseHist = [];
  r.app = APP_ID;
  r.schema = SCHEMA;
  return r;
}

function carregar() {
  try {
    const t = localStorage.getItem(CHAVE);
    if (t) {
      try { S = migrar(JSON.parse(t)); }
      catch (e) {
        // Nunca descarta dados: guarda o texto original antes de começar do zero.
        localStorage.setItem(CHAVE + '.corrompido.' + Date.now(), t);
        S = padrao();
        setTimeout(() => toast('Os registros estavam ilegíveis. Uma cópia foi guardada; restaure um backup em Mais.'), 500);
      }
    } else S = padrao();
  } catch (e) { armazenamentoOk = false; S = padrao(); }
}

function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(S)); armazenamentoOk = true; }
  catch (e) { armazenamentoOk = false; toast('Não foi possível salvar neste navegador. Exporte um backup.'); }
}

// ---------- Datas ----------
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const diff = (a, b) => { const A = pd(a), B = pd(b); return Math.round((Date.UTC(A.getFullYear(), A.getMonth(), A.getDate()) - Date.UTC(B.getFullYear(), B.getMonth(), B.getDate())) / 864e5); };
const hoje = () => ymd(new Date());
const br = s => `${s.slice(8)}/${s.slice(5, 7)}`;
const brAno = s => `${br(s)}/${s.slice(0, 4)}`;
const DSEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const DCURTO = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function semanaDe(s) { return s < PROGRAMA.semana1 ? 0 : Math.floor(diff(s, PROGRAMA.semana1) / 7) + 1; }
function diaN(s) { return diff(s, PROGRAMA.inicio) + 1; }
function fasePrevista(w) { return w <= 2 ? 1 : w <= 4 ? 2 : w <= 8 ? 3 : 4; }
function inicioSemana(w) { return addD(PROGRAMA.semana1, 7 * (w - 1)); }
function descargaProgramada(s) { return PROGRAMA.semanasDescarga.includes(semanaDe(s)); }
function emDescarga(s) { const w = semanaDe(s); return descargaProgramada(s) || (S.descargaManual != null && S.descargaManual === w); }
function noPrograma(s) { return s >= PROGRAMA.inicio && s <= PROGRAMA.fimSemana13; }

// ---------- Registros do dia ----------
function diaLer(s) { return S.dias[s] || {}; }
function dia(s) {
  if (!S.dias[s]) S.dias[s] = {};
  const r = S.dias[s];
  if (!r.fase && noPrograma(s) && s <= hoje()) r.fase = S.fase;
  return r;
}
function faseDia(s) { const r = diaLer(s); return r.fase || S.fase; }

function componentesDia(s) {
  const r = diaLer(s);
  if (Array.isArray(r.troca) && r.troca.length) return r.troca;
  if (ENTRADA[s]) return ENTRADA[s];
  if (!noPrograma(s)) return [];
  return AGENDA[faseDia(s)][pd(s).getDay()];
}

function teveTreino(r) {
  if (!r) return false;
  if (r.series && Object.values(r.series).some(x => x && x.f)) return true;
  if (r.cardio && Object.values(r.cardio).some(x => x && x.ok)) return true;
  if (r.itens && Object.values(r.itens).some(Boolean)) return true;
  return false;
}

function nSeries(base, s, comp) {
  let n = base;
  if (emDescarga(s) && comp !== 'core') n = n >= 3 ? 2 : 1;
  if (diaLer(s).modo === 'reduzido') n = Math.max(1, n - 1);
  return n;
}

// ---------- Semáforo lombar ----------
function semaforo(r) {
  const l = r.lombar || {};
  if ((l.emerg || []).length) return 'emergencia';
  if ((l.verm || []).length) return 'vermelho';
  const d = r.dorDepois, a = r.checkin && r.checkin.dorAntes, h = S.config.dorHabitual;
  if ((l.amar || []).length || (d != null && d >= h + 2) || (d != null && a != null && d - a >= 2)) return 'amarelo';
  if (d == null) return null;
  return 'verde';
}
const SEM_TXT = {
  verde: ['Verde', 'Dor leve ou igual à de sempre. Continue o programa.'],
  amarelo: ['Amarelo', 'Adapte: reduza amplitude, carga, velocidade ou duração. Não avance de nível até voltar ao verde.'],
  vermelho: ['Vermelho', 'Pare o treino e procure avaliação profissional antes de continuar.'],
  emergencia: ['Emergência', 'Procure atendimento médico imediato (pronto-socorro ou SAMU 192). Não continue o treino.'],
};

// ---------- Corrida e corda: progressão manual ----------
function linhaCorridaDia(s) {
  const r = diaLer(s);
  if (r.cardio && r.cardio.corrida && r.cardio.corrida.sem) return r.cardio.corrida.sem;
  const w = semanaDe(s);
  if (PROGRAMA.semanasDescarga.includes(w)) return w;
  return CORRIDA_PROG[S.corridaNivel];
}
function capCorrida(s) {
  const w = Math.max(1, Math.min(13, semanaDe(s)));
  let cap = 0;
  CORRIDA_PROG.forEach((row, i) => { if (row <= w) cap = i; });
  return cap;
}
function sessoesOk(tipo, nivel) {
  return Object.keys(S.dias).filter(d => {
    const r = S.dias[d], c = r.cardio && r.cardio[tipo];
    if (!c || !c.ok || c.nivel !== nivel) return false;
    if (tipo === 'corrida') return semaforo(r) === 'verde' && r.ok24 === true;
    return r.ok24 === true && !['vermelho', 'emergencia'].includes(semaforo(r));
  }).length;
}
function segCorrida(row) {
  const L = CORRIDA[row];
  const segs = [{ l: 'Aquecimento — caminhada leve', s: 300 }];
  if (L.especial) L.especial.forEach(([l, m]) => segs.push({ l, s: m * 60, tipo: l.startsWith('Corrida') ? 'corre' : 'anda' }));
  else for (let i = 1; i <= L.n; i++) {
    segs.push({ l: `Corrida ${i}/${L.n}`, s: L.c * 60, tipo: 'corre' });
    segs.push({ l: `Caminhada ${i}/${L.n}`, s: L.a * 60, tipo: 'anda' });
  }
  segs.push({ l: 'Desaquecimento — caminhada leve', s: 300 });
  return segs;
}
function descCorrida(row) {
  const L = CORRIDA[row];
  if (row === 12) return '15 min correndo + 2 andando + 8 correndo + 2 andando';
  if (row === 13) return '20 min contínuos (25 só se 20 for fácil)';
  return `${L.n} × (${L.c} min correndo + ${L.a} min andando)`;
}
function totalSeg(segs) { return segs.reduce((a, x) => a + x.s, 0); }

function linhaCordaDia(s) {
  const r = diaLer(s);
  if (r.cardio && r.cardio.corda && r.cardio.corda.nivelObj) return r.cardio.corda.nivelObj;
  const w = semanaDe(s);
  if (CORDA_DESCARGA[w]) return CORDA_DESCARGA[w];
  return CORDA[S.cordaNivel];
}
function capCorda(s) { const w = semanaDe(s); let cap = -1; CORDA.forEach((c, i) => { if (c.desde <= w) cap = i; }); return cap; }
function segCorda(L) {
  const segs = [{ l: 'Prepare-se', s: 5 }];
  for (let i = 1; i <= L.n; i++) {
    segs.push({ l: `Pular ${i}/${L.n}`, s: L.on, tipo: 'corre' });
    if (i < L.n) segs.push({ l: 'Descanso', s: L.off, tipo: 'anda' });
  }
  return segs;
}

// ---------- Cronômetro (baseado no relógio real) ----------
let ultimoIdx = null, wakeLock = null, actx = null;

function audioPronto() {
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* sem som */ }
}
function bip(n = 1) {
  try { if (navigator.vibrate) navigator.vibrate(n > 1 ? [250, 120, 250, 120, 250] : 250); } catch (e) {}
  if (!S.config.som || !actx || document.hidden) return;
  try {
    for (let i = 0; i < n; i++) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = n > 1 ? 660 : 880; o.connect(g); g.connect(actx.destination);
      const t0 = actx.currentTime + i * 0.3;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      o.start(t0); o.stop(t0 + 0.22);
    }
  } catch (e) {}
}
async function manterTela(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock && !document.hidden) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}

function tDecorrido(t) { return ((t.pausadoEm || Date.now()) - t.inicio - t.pausaTotal) / 1000; }
function tPos(t) {
  const e = tDecorrido(t); let acc = 0;
  for (let i = 0; i < t.segs.length; i++) { if (e < acc + t.segs[i].s) return { i, resta: acc + t.segs[i].s - e, e }; acc += t.segs[i].s; }
  return { i: t.segs.length, resta: 0, e, fim: true };
}
function iniciarTimer(titulo, segs, dataDia, marca) {
  const t = S.timer;
  if (t && !t.fim && !t.descanso) { if (!confirm(`Há um cronômetro em andamento (${t.titulo}). Substituir?`)) return; }
  audioPronto();
  S.timer = { titulo, segs, inicio: Date.now(), pausadoEm: null, pausaTotal: 0, dia: dataDia, marca: marca || null, fim: false, descanso: false };
  ultimoIdx = 0; salvar(); manterTela(true); tick(); bip(1);
}
function iniciarDescanso(seg, dataDia) {
  const t = S.timer;
  if (t && !t.fim && !t.descanso) return; // não interrompe cronômetro de exercício
  audioPronto();
  S.timer = { titulo: 'Descanso', segs: [{ l: 'Descanso', s: seg }], inicio: Date.now(), pausadoEm: null, pausaTotal: 0, dia: dataDia, marca: null, fim: false, descanso: true };
  ultimoIdx = 0; salvar(); tick();
}
function aplicarMarcas(t, ate) {
  let mudou = false;
  for (let j = 0; j < Math.min(ate, t.segs.length); j++) {
    const m = t.segs[j].m; if (!m) continue;
    const r = dia(t.dia);
    if (m.tipo === 'serie') { r.series = r.series || {}; if (!r.series[m.k] || !r.series[m.k].f) { r.series[m.k] = { f: 1, r: m.reps || 0, seg: m.seg || 0 }; mudou = true; } }
  }
  if (t.fim && t.marca) {
    const r = dia(t.dia); r.cardio = r.cardio || {};
    const c = r.cardio[t.marca.c];
    if (!c || !c.ok) { r.cardio[t.marca.c] = Object.assign({ ok: 1, em: Date.now() }, t.marca.extra || {}); mudou = true; }
  }
  return mudou;
}
function tick() {
  const t = S.timer, box = document.getElementById('timer');
  if (!t) { box.hidden = true; document.body.classList.remove('com-timer'); return; }
  box.hidden = false; document.body.classList.add('com-timer');
  const p = tPos(t);
  if (ultimoIdx === null) ultimoIdx = p.i; // ao reabrir: sem bipes atrasados
  if (p.i !== ultimoIdx) {
    if (p.i > ultimoIdx) bip(p.fim ? 3 : 1);
    ultimoIdx = p.i;
  }
  let mudou = false;
  if (p.fim && !t.fim) { t.fim = true; manterTela(false); mudou = true; }
  if (aplicarMarcas(t, p.i)) mudou = true;
  if (mudou) { salvar(); render(); return; }
  const seg = t.segs[Math.min(p.i, t.segs.length - 1)];
  const prox = t.segs[p.i + 1];
  const fmt = x => { x = Math.max(0, Math.ceil(x)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
  const total = totalSeg(t.segs);
  box.className = 'timer ' + (t.fim ? 'fim' : seg.tipo === 'corre' ? 'corre' : seg.l.startsWith('Descanso') || seg.tipo === 'anda' ? 'anda' : '');
  box.innerHTML = `
    <div class="t-top"><b>${h(t.titulo)}</b><span>${t.fim ? 'Concluído' : `Etapa ${p.i + 1} de ${t.segs.length}`}</span></div>
    <div class="t-seg">${t.fim ? 'Concluído ✓' : h(seg.l)}</div>
    <div class="t-tempo">${t.fim ? fmt(total) : fmt(p.resta)}</div>
    <div class="t-prox">${t.fim ? 'Tempo total' : prox ? 'Próxima: ' + h(prox.l) : 'Última etapa'}${t.pausadoEm ? ' · PAUSADO' : ''}</div>
    <div class="t-barra"><i style="width:${Math.min(100, p.e / total * 100)}%"></i></div>
    <div class="t-bts">
      ${t.fim ? '' : t.pausadoEm ? '<button data-a="t-retomar">Retomar</button>' : '<button data-a="t-pausar">Pausar</button>'}
      ${t.fim ? '' : '<button data-a="t-pular" class="sec">Pular etapa</button>'}
      <button data-a="t-reiniciar" class="sec">Reiniciar</button>
      <button data-a="t-encerrar" class="sec">${t.fim ? 'Fechar' : 'Encerrar'}</button>
    </div>`;
}

// ---------- Utilidades ----------
function h(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function num(v) { if (v === '' || v == null) return null; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; }
function fmtN(n, d = 1) { return n == null ? '—' : n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }); }
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 3200); }
function media(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; }

// ---------- Renderização ----------
function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('ativo', b.dataset.aba === ui.aba));
  const m = document.getElementById('main');
  const telas = { hoje: telaHoje, calendario: telaCalendario, progresso: telaProgresso, comida: telaComida, mais: telaMais };
  m.innerHTML = (armazenamentoOk ? '' : '<div class="alerta amarelo">O navegador não está permitindo salvar. Exporte um backup em Mais.</div>') + telas[ui.aba]();
  tick();
}

function cabecalhoDia(s) {
  const w = semanaDe(s), f = faseDia(s);
  let rot;
  if (s < PROGRAMA.inicio) rot = 'Antes do início do programa';
  else if (s > PROGRAMA.fimSemana13) rot = 'Programa encerrado';
  else rot = `Dia ${diaN(s)}${diaN(s) <= 90 ? ' de 90' : ''} · ${w === 0 ? 'Entrada' : 'Semana ' + w} · Fase ${f} — ${FASES[f].nome}`;
  let selos = '';
  if (s === hoje()) selos += '<span class="selo">Hoje</span>';
  if (noPrograma(s) && emDescarga(s)) selos += '<span class="selo lima">Descarga</span>';
  return `<div class="dianav">
    <button data-a="dia" data-n="-1" aria-label="Dia anterior">‹</button>
    <div><b>${DSEM[pd(s).getDay()]}, ${brAno(s)}</b><small>${rot}</small><div>${selos}</div></div>
    <button data-a="dia" data-n="1" aria-label="Próximo dia">›</button></div>`;
}

function avisosDia(s) {
  let a = '';
  const hj = hoje();
  if (hj < PROGRAMA.inicio && s === PROGRAMA.inicio) a += '<div class="alerta">Prévia: o programa começa na sexta, 18/12.</div>';
  if (s === PROGRAMA.dia90) a += '<div class="alerta lima">Dia 90: encerramento dos 90 dias. A semana 13, com os testes finais, vai até 21/03.</div>';
  else if (s > PROGRAMA.dia90 && s <= PROGRAMA.fimSemana13) a += '<div class="alerta">Depois do dia 90: semana 13 de testes, até 21/03.</div>';
  if (noPrograma(s) && semanaDe(s) > 0) {
    const fp = fasePrevista(semanaDe(s)), f = faseDia(s);
    if (fp > f) a += `<div class="alerta">Pela data, esta semana seria da Fase ${fp}. Você está na Fase ${f}: o app mostra o treino da sua fase. Avance em Mais → Fase e critérios quando cumprir os critérios.</div>`;
  }
  return a;
}

function recomendacao(c) {
  if (!c) return null;
  if (c.doente) return ['descanso', 'Doença ou febre: sem treino intenso hoje.'];
  if (c.sono != null && c.sono < 5) return ['descanso', 'Dormiu menos de 5 h: descanso ou mobilidade leve.'];
  if (c.turno) return ['descanso', 'Turno muito pesado: caminhada leve ou descanso.'];
  if (c.sono != null && c.sono < 6) return [c.recup != null && c.recup <= 2 ? 'reduzido' : 'normal', 'Dormiu 5–6 h: se estiver cansado, corte 30–50% das séries (modo reduzido).'];
  if (c.sono != null && c.sono < 7) return ['normal', 'Dormiu 6–7 h: treino normal ou um pouco reduzido, se estiver disposto.'];
  if (c.sono != null) return ['normal', 'Dormiu 7 h ou mais: treino normal.'];
  return null;
}

function ultimoTreinoAntes(s) {
  return Object.keys(S.dias).filter(d => d < s && teveTreino(S.dias[d])).sort().pop() || null;
}

function cardCheckin(s) {
  const r = diaLer(s), c = r.checkin || {};
  const ant = ultimoTreinoAntes(s);
  const rec = recomendacao(c);
  const modos = [['normal', 'Normal'], ['reduzido', 'Reduzido'], ['treino15', '15 minutos'], ['descanso', 'Descanso'], ['adiado', 'Adiar']];
  const modo = r.modo || 'normal';
  let pergunta24 = '';
  if (ant && diff(s, ant) <= 3) {
    const ra = S.dias[ant];
    const v = ra.ok24 === true ? 'nao' : ra.piorou24h ? 'sim' : '';
    pergunta24 = `<div class="campo"><label>Depois do treino de ${br(ant)}, a lombar ou as pernas (canela, panturrilha, Aquiles, sola do pé) pioraram nas 24 h seguintes?</label>
      <div class="seg2"><button data-a="p24" data-d="${ant}" data-v="nao" class="${v === 'nao' ? 'on' : ''}">Não</button><button data-a="p24" data-d="${ant}" data-v="sim" class="${v === 'sim' ? 'on' : ''}">Sim, pioraram</button></div></div>`;
  }
  return `<section class="card"><h2>Como você está</h2>
    <div class="grid2">
      <div class="campo"><label>Horas de sono</label><input type="number" inputmode="decimal" step="0.5" min="0" max="14" data-c="sono" value="${c.sono ?? ''}"></div>
      <div class="campo"><label>Dor lombar agora (0–10)</label><input type="number" inputmode="numeric" min="0" max="10" data-c="dorAntes" value="${c.dorAntes ?? ''}"></div>
    </div>
    <div class="campo"><label>Recuperação (1 = muito cansado, 5 = ótimo)</label>
      <div class="escala">${[1, 2, 3, 4, 5].map(n => `<button data-a="recup" data-v="${n}" class="${c.recup === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <label class="chk"><input type="checkbox" data-c="turno" ${c.turno ? 'checked' : ''}> Turno de trabalho muito pesado</label>
    <label class="chk"><input type="checkbox" data-c="doente" ${c.doente ? 'checked' : ''}> Doença ou febre</label>
    ${pergunta24}
    ${rec ? `<p class="rec">${h(rec[1])}</p>` : ''}
    <div class="campo"><label>Treino de hoje</label><div class="modos">${modos.map(([k, l]) => `<button data-a="modo" data-v="${k}" class="${modo === k ? 'on' : ''}${rec && rec[0] === k && modo !== k ? ' sugerido' : ''}">${l}</button>`).join('')}</div>
    <small class="muted">Adiar, adaptar ou repetir não tem penalidade. Treino perdido não se compensa no dia seguinte.</small></div>
  </section>`;
}

function chipsSeries(s, comp, exId, n, reps, opt, f) {
  const r = diaLer(s), ser = r.series || {};
  let out = '';
  for (let i = 0; i < n; i++) {
    const k = `${comp}:${exId}:${i}`, v = ser[k];
    const txt = v && v.f ? (opt.seg ? '✓' : `✓ ${v.r}`) : `S${i + 1}`;
    out += `<button class="chip ${v && v.f ? 'feito' : ''}" data-a="serie" data-k="${k}" data-reps="${reps}" data-seg="${opt.seg || 0}" data-desc="${comp === 'core' ? 40 : FASES[f].descanso}">${txt}</button>`;
  }
  return out;
}

function blocoExercicios(s, comp, lista, f) {
  return lista.map(([id, base, alvo, reps, opt = {}]) => {
    const n = nSeries(base, s, comp);
    const e = EX[id];
    const crono = opt.seg ? `<button class="mini" data-a="crono-serie" data-comp="${comp}" data-id="${id}" data-n="${n}" data-seg="${opt.seg}" data-lado="${opt.lado ? 1 : 0}" data-desc="${comp === 'core' ? 40 : FASES[f].descanso}">▶ Cronometrar</button>` : '';
    return `<div class="ex"><details><summary><span>${h(e.nome)}</span><em>${n} × ${h(alvo)}${n !== base ? ` <s>${base}</s>` : ''}</em></summary><p>${h(e.instr)}</p></details>
      <div class="chips">${chipsSeries(s, comp, id, n, reps, opt, f)}${crono}</div></div>`;
  }).join('');
}

function cardForca(s, letra, f) {
  const comp = 'forca' + letra, r = diaLer(s);
  let nota = `RIR ${emDescarga(s) ? '4–5' : FASES[f].rir} · descanso ${FASES[f].descansoTxt}`;
  if (emDescarga(s)) nota += ' · semana de descarga: séries reduzidas';
  if (r.modo === 'reduzido') nota += ' · modo reduzido: 1 série a menos';
  return `<section class="card"><h2>Força ${letra}</h2><p class="muted">${nota}. Toque na série ao terminar; o descanso começa sozinho. Toque de novo para ajustar as repetições.</p>
    ${blocoExercicios(s, comp, FORCA[f][letra], f)}</section>`;
}

function cardCore(s, f) {
  const C = CORE[f];
  let nota = C.nota;
  if (emDescarga(s)) nota += ' Semana de descarga: reduza cerca de 30–40% (1 exercício a menos).';
  return `<section class="card"><h2>Core — nível ${f}</h2><p class="muted">${h(nota)}</p>${blocoExercicios(s, 'core', C.ex, f)}</section>`;
}

function cardMobilidade(s, titulo) {
  const r = diaLer(s), it = r.itens || {};
  return `<section class="card"><h2>${titulo || 'Mobilidade'}</h2><p class="muted">Sem forçar amplitudes desconfortáveis.</p>
    ${MOBILIDADE.map(([id, dose]) => `<label class="chk item"><input type="checkbox" data-c="item" data-k="mob:${id}" ${it['mob:' + id] ? 'checked' : ''}><span><b>${h(EX[id].nome)}</b> · ${dose}<small>${h(EX[id].instr)}</small></span></label>`).join('')}
  </section>`;
}

function statusCardio(s, tipo) {
  const c = diaLer(s).cardio && diaLer(s).cardio[tipo];
  if (!c) return '';
  if (c.pulado) return '<p class="ok-txt">Pulado hoje.</p>';
  return c.ok ? `<p class="ok-txt">✓ Concluído</p>` : '';
}

function cardCorrida(s, f) {
  const row = linhaCorridaDia(s), segs = segCorrida(row);
  const w = semanaDe(s), descarga = PROGRAMA.semanasDescarga.includes(w);
  const nivelAtual = CORRIDA_PROG[S.corridaNivel];
  const ok = sessoesOk('corrida', nivelAtual);
  const cap = capCorrida(s), prox = CORRIDA_PROG[S.corridaNivel + 1];
  let prog = '';
  if (!descarga && prox) {
    if (ok >= 2 && S.corridaNivel < cap) prog = `<button class="sec" data-a="avancar-corrida">Avançar para a semana ${prox} da planilha</button>`;
    else if (ok >= 2) prog = `<p class="muted">2 corridas no verde ✓. A semana ${prox} fica disponível a partir de ${br(inicioSemana(prox))}.</p>`;
    else prog = `<p class="muted">Para avançar: 2 corridas da semana ${nivelAtual} no verde e sem piora nas 24 h (${ok}/2). Senão, repita a semana.</p>`;
  }
  const aviso1 = f === 1 || w === 0 ? '<p class="alerta">A corrida começa depois de 2 caminhadas de 30 min no verde. Isso é um critério prático do programa, não uma liberação médica para impacto. A avaliação presencial da coluna continua recomendada.</p>' : '';
  return `<section class="card"><h2>Corrida/caminhada</h2>
    <p><b>Semana ${row} da planilha${descarga ? ' (descarga)' : ''}:</b> ${descCorrida(row)}</p>
    <p class="muted">Total ${Math.round(totalSeg(segs) / 60)} min com 5 min de caminhada antes e depois. Esforço ${f >= 3 ? '6 (moderado)' : '4–5 (consegue conversar)'}. No calor, corra antes das 8h ou depois das 18h.</p>
    ${aviso1}
    <div class="bts"><button data-a="crono-corrida" data-row="${row}">▶ Iniciar cronômetro</button><button class="sec" data-a="feito-cardio" data-c="corrida" data-row="${row}">Marcar feita</button></div>
    ${statusCardio(s, 'corrida')}${prog}</section>`;
}

function cardCaminhada(s) {
  return `<section class="card"><h2>Caminhada 30 min</h2><p class="muted">Ritmo confortável, esforço 4–5.</p>
    <div class="bts"><button data-a="crono-caminhada" data-min="30">▶ Iniciar cronômetro</button><button class="sec" data-a="feito-cardio" data-c="caminhada">Marcar feita</button></div>${statusCardio(s, 'caminhada')}</section>`;
}

function cardCorda(s, f) {
  if (f < 2) return '<section class="card"><h2>Corda</h2><p class="muted">Sem corda na Fase 1.</p></section>';
  const L = linhaCordaDia(s), w = semanaDe(s);
  const descarga = !!CORDA_DESCARGA[w];
  const ok = sessoesOk('corda', S.cordaNivel), cap = capCorda(s), prox = CORDA[S.cordaNivel + 1];
  let prog = '';
  if (!descarga && prox) {
    if (ok >= 1 && S.cordaNivel < cap) prog = `<button class="sec" data-a="avancar-corda">Avançar para ${prox.rotulo.toLowerCase()}</button>`;
    else if (ok >= 1) prog = `<p class="muted">Sem dor ✓. O próximo nível fica disponível a partir de ${br(inicioSemana(prox.desde))}.</p>`;
    else prog = '<p class="muted">Para avançar: uma sessão sem dor na canela, panturrilha, Aquiles ou sola do pé nas 24 h seguintes. Senão, repita a dose.</p>';
  }
  return `<section class="card"><h2>Corda <span class="selo">Opcional</span></h2>
    <p><b>${h(L.rotulo)}:</b> ${L.n} séries de ${L.on} s pulando, ${L.off} s de descanso (${Math.round(L.n * L.on / 60 * 10) / 10} min pulando).</p>
    <p class="muted">Pulos baixos, aterrissagem suave, de tênis e em piso com amortecimento. Com as pernas cansadas ou depois de corrida difícil, pule a corda hoje.</p>
    <div class="bts"><button data-a="crono-corda">▶ Iniciar cronômetro</button><button class="sec" data-a="feito-cardio" data-c="corda">Marcar feita</button><button class="sec" data-a="pular-corda">Pular hoje</button></div>
    ${statusCardio(s, 'corda')}${prog}</section>`;
}

function cardTreino001(s) {
  const r = diaLer(s), it = r.itens || {};
  const core = [['contracao', 3, '15 s', 0, { seg: 15 }], ['deadbug', 2, '6 por lado', 6, { lado: true }], ['birddog', 2, '6 por lado', 6, { lado: true }], ['prancha_adapt', 2, '15 s', 0, { seg: 15 }]];
  return `<section class="card"><h2>Treino 001 — O retorno</h2>
    <p class="muted">40–45 min. Sem teste máximo: faça só o que for bem tolerado. Anote peso, cintura e sono antes.</p>
    <div class="bts"><button data-a="crono-001">▶ Caminhada 5 + 20 + 5 min</button><button class="sec" data-a="feito-cardio" data-c="caminhada">Marcar caminhada feita</button></div>
    ${statusCardio(s, 'caminhada')}
    ${blocoExercicios(s, 'treino001', core, 1)}
    <label class="chk item"><input type="checkbox" data-c="item" data-k="mob:suave" ${it['mob:suave'] ? 'checked' : ''}><span><b>Mobilidade suave</b> · 5 min</span></label>
  </section>`;
}

function cardTreino15(s) {
  const it = diaLer(s).itens || {};
  return `<section class="card"><h2>Treino de 15 minutos</h2><p class="muted">Para dias cansado, sem sintomas preocupantes.</p>
    ${TREINO15.map(([n, d], i) => `<label class="chk item"><input type="checkbox" data-c="item" data-k="t15:${i}" ${it['t15:' + i] ? 'checked' : ''}><span><b>${n}</b> · ${d}</span></label>`).join('')}</section>`;
}

function cardFutebol(s) {
  const it = diaLer(s).itens || {};
  return `<section class="card"><h2>Preparo para o futebol <span class="selo">Opcional</span></h2>
    <p class="muted">Só se estiver recuperado e depois de avaliação presencial. Descanso 45–60 s. Nunca acelere no máximo. Uma partida de futebol substitui uma corrida da semana.</p>
    ${FUTEBOL.map(([id, d]) => `<label class="chk item"><input type="checkbox" data-c="item" data-k="fut:${id}" ${it['fut:' + id] ? 'checked' : ''}><span><b>${h(EX[id].nome)}</b> · ${d}<small>${h(EX[id].instr)}</small></span></label>`).join('')}</section>`;
}

function cardSemaforo(s) {
  const r = diaLer(s), l = r.lombar || {};
  const sem = semaforo(r);
  const grupo = (tipo, lista, chave) => lista.map((t, i) => `<label class="chk"><input type="checkbox" data-c="sinal" data-g="${chave}" data-i="${i}" ${(l[chave] || []).includes(i) ? 'checked' : ''}> ${t}</label>`).join('');
  return `<section class="card"><h2>Lombar depois do treino</h2>
    <div class="campo"><label>Dor lombar depois (0–10)</label><input type="number" inputmode="numeric" min="0" max="10" data-c="dorDepois" value="${r.dorDepois ?? ''}"></div>
    <details class="sinais"><summary>Sinais de alerta (toque para abrir)</summary>
      <p class="muted">Adaptar:</p>${grupo('amarelo', SEMAFORO_SINAIS.amarelo, 'amar')}
      <p class="muted">Parar:</p>${grupo('vermelho', SEMAFORO_SINAIS.vermelho, 'verm')}
      <p class="muted">Emergência:</p>${grupo('emergencia', SEMAFORO_SINAIS.emergencia, 'emerg')}
    </details>
    ${sem ? `<div class="semaforo ${sem}"><b>${SEM_TXT[sem][0]}</b><span>${SEM_TXT[sem][1]}</span></div>` : '<p class="muted">Preencha a dor depois do treino para ver o semáforo.</p>'}
    <p class="muted">Sua dor habitual está em ${S.config.dorHabitual}/10 (altere em Mais). O app não faz diagnóstico nem substitui avaliação profissional.</p>
  </section>`;
}

function cardRegistros(s) {
  const r = diaLer(s);
  const ml = r.agua || 0, meta = S.config.aguaMeta;
  return `<section class="card"><h2>Registros do dia</h2>
    <div class="grid2">
      <div class="campo"><label>Peso (kg, em jejum)</label><input type="number" inputmode="decimal" step="0.1" data-c="peso" value="${r.peso ?? ''}"></div>
      <div class="campo"><label>Cintura (cm, no umbigo)</label><input type="number" inputmode="decimal" step="0.5" data-c="cintura" value="${r.cintura ?? ''}"></div>
    </div>
    <div class="campo"><label>Água: ${fmtN(ml / 1000, 2)} de ${fmtN(meta / 1000, 1)} L</label><div class="barra"><i style="width:${Math.min(100, ml / meta * 100)}%"></i></div>
      <div class="bts"><button class="sec" data-a="agua" data-v="250">+250 mL</button><button class="sec" data-a="agua" data-v="500">+500 mL</button><button class="sec" data-a="agua" data-v="-250">−250</button></div></div>
    <div class="campo"><label>Observações</label><textarea data-c="notas" rows="2" placeholder="Como foi o treino, o intestino, o trabalho...">${h(r.notas || '')}</textarea></div>
  </section>`;
}

function telaHoje() {
  const s = ui.data, r = diaLer(s), f = faseDia(s), comps = componentesDia(s);
  let html = cabecalhoDia(s) + avisosDia(s);
  if (!noPrograma(s)) {
    html += `<section class="card"><p>${s < PROGRAMA.inicio ? 'O programa começa na sexta, 18/12/2026.' : 'O programa terminou em 21/03/2027 (semana 13). Exporte seu backup e o relatório em Mais.'}</p>
      ${s < PROGRAMA.inicio ? '<button data-a="ir" data-d="2026-12-18">Ver o Dia 1</button>' : ''}</section>` + cardRegistros(s);
    return html;
  }
  const sem = semaforo(r);
  if (sem === 'emergencia') html += `<div class="alerta vermelho"><b>Emergência.</b> ${SEM_TXT.emergencia[1]}</div>`;
  html += cardCheckin(s);
  const modo = r.modo || 'normal';
  if (modo === 'adiado') html += '<section class="card"><h2>Treino adiado</h2><p class="muted">Sem penalidade. Faça outro dia usando "Trocar o treino deste dia".</p></section>';
  else if (modo === 'descanso') html += '<section class="card"><h2>Descanso</h2><p class="muted">Recuperação também é treino. Se quiser, faça a mobilidade leve.</p></section>' + cardMobilidade(s, 'Mobilidade leve (opcional)');
  else if (modo === 'treino15') html += cardTreino15(s);
  else comps.forEach(c => {
    if (c === 'forcaA') html += cardForca(s, 'A', f);
    else if (c === 'forcaB') html += cardForca(s, 'B', f);
    else if (c === 'core') html += cardCore(s, f);
    else if (c === 'corrida') html += cardCorrida(s, f);
    else if (c === 'caminhada') html += cardCaminhada(s);
    else if (c === 'mobilidade') html += cardMobilidade(s);
    else if (c === 'corda') html += cardCorda(s, f);
    else if (c === 'treino001') html += cardTreino001(s);
    else if (c === 'futebol') html += cardFutebol(s);
    else if (c === 'descanso') html += '<section class="card"><h2>Descanso</h2><p class="muted">Dia livre de treino.</p></section>';
    else if (c === 'descansoMob') html += cardMobilidade(s, 'Descanso ou mobilidade (10 min)');
    else if (c === 'livre') html += '<section class="card"><h2>Livre</h2><p class="muted">Caminhada ou futebol leve, se quiser. Uma partida substitui uma corrida da semana, não se soma a ela.</p></section>';
  });
  const opcoes = [['', 'Treino previsto'], ['forcaA,core', 'Força A + core'], ['forcaB,core', 'Força B + core'], ['corrida', 'Corrida'], ['caminhada,mobilidade', 'Caminhada + mobilidade'], ['corda,mobilidade', 'Corda + mobilidade'], ['mobilidade', 'Só mobilidade'], ['descanso', 'Descanso']];
  const atual = Array.isArray(r.troca) ? r.troca.join(',') : '';
  html += `<section class="card"><h2>Trocar o treino deste dia</h2><p class="muted">Use para repetir, adiar ou encaixar o treino em outro dia, mantendo a ordem da semana.</p>
    <select data-c="troca">${opcoes.map(([v, l]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${l}</option>`).join('')}</select></section>`;
  if (!['descanso', 'adiado'].includes(modo) && !(comps.length === 1 && ['descanso', 'livre'].includes(comps[0]))) html += cardSemaforo(s);
  html += cardRegistros(s);
  html += `<button class="grande ${r.concluido ? 'feito' : ''}" data-a="concluir">${r.concluido ? '✓ Dia concluído (toque para desfazer)' : 'Concluir o dia'}</button>`;
  return html;
}

// ---------- Calendário ----------
function statusDia(s) {
  const r = diaLer(s);
  if (r.modo === 'adiado') return 'adiado';
  if (r.concluido || teveTreino(r)) return 'feito';
  const c = componentesDia(s);
  if (c.every(x => ['descanso', 'livre'].includes(x))) return 'folga';
  return s < hoje() ? 'perdido' : 'previsto';
}
function telaCalendario() {
  let html = '<h1>Calendário</h1><p class="muted">Toque num dia para abrir. As fases não mudam sozinhas pela data: só avançam quando você cumpre os critérios.</p>';
  html += '<div class="legenda"><span class="lg feito"></span>Feito <span class="lg adiado"></span>Adiado <span class="lg previsto"></span>Previsto <span class="lg folga"></span>Folga</div>';
  for (let w = 0; w <= 13; w++) {
    const ini = w === 0 ? '2026-12-14' : inicioSemana(w);
    const fp = w === 0 ? 1 : fasePrevista(w);
    const desc = PROGRAMA.semanasDescarga.includes(w);
    html += `<div class="semana"><div class="sem-tit">${w === 0 ? 'Entrada' : 'Semana ' + w} <small>${br(ini)}–${br(addD(ini, 6))} · Fase ${fp}${desc ? ' · descarga' : ''}</small></div><div class="sem-dias">`;
    for (let i = 0; i < 7; i++) {
      const s = addD(ini, i);
      if (s < PROGRAMA.inicio) { html += '<span class="cel vazia"></span>'; continue; }
      const st = statusDia(s);
      const marca = s === PROGRAMA.dia90 ? '<i>90</i>' : s === PROGRAMA.fimSemana13 ? '<i>fim</i>' : '';
      html += `<button class="cel ${st} ${s === hoje() ? 'hoje' : ''}" data-a="ir" data-d="${s}"><small>${DCURTO[pd(s).getDay()]}</small>${s.slice(8)}${marca}</button>`;
    }
    html += '</div></div>';
  }
  html += '<p class="muted">"90" marca 17/03/2027, o dia 90. "fim" marca 21/03/2027, o fim da semana 13.</p>';
  return html;
}

// ---------- Progresso ----------
function serie(campo) { return Object.keys(S.dias).sort().filter(d => S.dias[d][campo] != null).map(d => [d, S.dias[d][campo]]); }
function mediaMovel(pts, janela = 7) {
  return pts.map(([d]) => { const v = pts.filter(([x]) => x <= d && diff(d, x) < janela).map(p => p[1]); return [d, media(v)]; });
}
function grafico(series, unid) {
  const all = series.flatMap(x => x.pts);
  if (!all.length) return '<p class="muted">Sem registros ainda.</p>';
  const W = 340, H = 170, L = 38, R = 10, T = 12, B = 24;
  const ds = all.map(p => p[0]).sort();
  const d0 = ds[0], d1 = ds[ds.length - 1], span = Math.max(1, diff(d1, d0));
  const ys = all.map(p => p[1]);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 - y0 < 1) { y0 -= 0.5; y1 += 0.5; }
  const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
  const X = d => L + diff(d, d0) / span * (W - L - R), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  let g = '';
  for (let k = 0; k <= 3; k++) { const v = y0 + (y1 - y0) * k / 3; g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" class="grade"/><text x="${L - 4}" y="${Y(v) + 4}" text-anchor="end">${fmtN(v, 1)}</text>`; }
  g += `<text x="${L}" y="${H - 6}">${br(d0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${br(d1)}</text>`;
  series.forEach(sr => {
    if (sr.linha && sr.pts.length > 1) g += `<polyline fill="none" stroke="${sr.cor}" stroke-width="2.5" points="${sr.pts.map(([d, v]) => `${X(d).toFixed(1)},${Y(v).toFixed(1)}`).join(' ')}"/>`;
    if (sr.pontos) sr.pts.forEach(([d, v]) => { g += `<circle cx="${X(d).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" fill="${sr.cor}"/>`; });
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="graf" role="img" aria-label="Gráfico em ${unid}">${g}</svg>`;
}
function resumoSemanas() {
  const out = [];
  for (let w = 0; w <= 14; w++) {
    const ini = w === 0 ? '2026-12-14' : inicioSemana(w), fim = addD(ini, 6);
    const dias = Object.keys(S.dias).filter(d => d >= ini && d <= fim);
    const pesos = dias.map(d => S.dias[d].peso).filter(v => v != null);
    const cint = dias.sort().map(d => S.dias[d].cintura).filter(v => v != null);
    const dores = dias.map(d => S.dias[d].dorDepois).filter(v => v != null);
    out.push({ w, ini, fim, peso: pesos.length >= 2 ? media(pesos) : null, nPeso: pesos.length, cintura: cint.length ? cint[cint.length - 1] : null, dor: media(dores), treinos: dias.filter(d => teveTreino(S.dias[d]) || S.dias[d].concluido).length, completa: fim < hoje() });
  }
  return out;
}
function sugestaoCalorias() {
  const sem = resumoSemanas().filter(x => x.completa && x.w >= 1);
  const ult = sem.slice(-3);
  if (sem.length < 3 || ult.length < 3 || ult.some(x => x.peso == null)) return 'A regra começa a valer depois de 3 semanas completas com pelo menos 2 pesagens cada (a partir do fim da semana 3).';
  const [a, b, c] = ult;
  const p1 = a.peso - b.peso, p2 = b.peso - c.peso;
  const cint = ult.map(x => x.cintura).filter(v => v != null);
  const cintCaiu = cint.length >= 2 && cint[cint.length - 1] < cint[0];
  let txt = `Perda média: ${fmtN(p1, 2)} kg e ${fmtN(p2, 2)} kg nas últimas 2 semanas. `;
  if (p1 < 0.2 && p2 < 0.2) txt += cintCaiu ? 'Perda abaixo de 0,2 kg, mas a cintura diminuiu: mantenha e reavalie em 2 semanas. Cintura menor é sinal de progresso, mas não prova ganho de músculo.' : 'Perda abaixo de 0,2 kg e cintura parada: considere tirar ~150 kcal por dia ou somar ~2.000 passos por dia.';
  else if (p1 > 0.9 && p2 > 0.9) txt += 'Perda acima de 0,9 kg por semana: considere acrescentar 150–200 kcal por dia.';
  else txt += 'Dentro da faixa: mantenha.';
  return txt + ' O app não altera sua meta: a decisão é sua. Não ajuste em semana de doença ou desidratação.';
}
function telaProgresso() {
  const s = ui.data, r = diaLer(s);
  const pesos = serie('peso'), cint = serie('cintura'), dor = serie('dorDepois');
  let html = `<h1>Progresso</h1>
  <section class="card"><h2>Registrar em ${brAno(s)}</h2><div class="grid2">
    <div class="campo"><label>Peso (kg)</label><input type="number" inputmode="decimal" step="0.1" data-c="peso" value="${r.peso ?? ''}"></div>
    <div class="campo"><label>Cintura (cm)</label><input type="number" inputmode="decimal" step="0.5" data-c="cintura" value="${r.cintura ?? ''}"></div></div>
    <p class="muted">Pese-se 3–4 manhãs por semana, em jejum, depois do banheiro. Cintura 1x por semana na altura do umbigo, sem encolher a barriga.</p></section>
  <section class="card"><h2>Peso</h2><p class="legenda"><span class="lg" style="background:#8a8f96"></span>Registros <span class="lg" style="background:var(--lima)"></span>Média de 7 dias</p>
    ${grafico([{ pts: pesos, cor: '#8a8f96', pontos: true }, { pts: mediaMovel(pesos), cor: '#c6ff00', linha: true }], 'kg')}</section>
  <section class="card"><h2>Cintura (cm)</h2>${grafico([{ pts: cint, cor: '#c6ff00', linha: true, pontos: true }], 'cm')}</section>
  <section class="card"><h2>Dor lombar depois do treino (0–10)</h2>${grafico([{ pts: dor, cor: '#ffd23f', linha: true, pontos: true }], 'pontos')}</section>
  <section class="card"><h2>Ajuste das calorias</h2><p>${h(sugestaoCalorias())}</p></section>
  <section class="card"><h2>Por semana</h2><div class="tabela"><table><thead><tr><th>Sem</th><th>Peso médio</th><th>Variação</th><th>Cintura</th><th>Treinos</th></tr></thead><tbody>`;
  let ant = null;
  resumoSemanas().filter(x => x.ini <= hoje()).forEach(x => {
    const v = x.peso != null && ant != null ? x.peso - ant : null;
    html += `<tr><td>${x.w === 0 ? 'Ent.' : x.w}</td><td>${fmtN(x.peso)}</td><td>${v == null ? '—' : (v > 0 ? '+' : '') + fmtN(v, 2)}</td><td>${fmtN(x.cintura)}</td><td>${x.treinos}</td></tr>`;
    if (x.peso != null) ant = x.peso;
  });
  html += `</tbody></table></div></section>
  <section class="card"><h2>Metas de controle</h2><div class="tabela"><table><thead><tr><th>Indicador</th><th>Dia 30</th><th>Dia 60</th><th>Dia 90</th></tr></thead><tbody>
    <tr><td>Peso</td><td>Registrar</td><td>Registrar</td><td>82–85 kg</td></tr>
    <tr><td>Cintura</td><td>Medir</td><td>Medir</td><td>Menor</td></tr>
    <tr><td>Prancha frontal</td><td>25 s</td><td>35 s</td><td>45–60 s</td></tr>
    <tr><td>Corrida contínua</td><td>—</td><td>—</td><td>20–25 min</td></tr>
    <tr><td>Dor lombar</td><td>Comparar</td><td>Comparar</td><td>Igual ou menor</td></tr></tbody></table></div>
    <p class="muted">Projeção ilustrativa: a evolução real pode não ser linear.</p></section>`;
  return html;
}

// ---------- Alimentação ----------
function telaComida() {
  const s = ui.data, r = diaLer(s), itens = r.comida || [], c = S.config;
  const kcal = itens.reduce((a, x) => a + (x.k || 0), 0), prot = itens.reduce((a, x) => a + (x.p || 0), 0);
  const ml = r.agua || 0;
  const ontem = diaLer(addD(s, -1)).comida || [];
  return `<h1>Alimentação</h1><p class="muted">${DSEM[pd(s).getDay()]}, ${brAno(s)} <button class="link" data-a="ir-hoje">ir para hoje</button></p>
  <section class="card"><h2>Metas do dia</h2>
    <div class="campo"><label>Calorias: ${Math.round(kcal)} de ${c.kcalMin}–${c.kcalMax} kcal</label><div class="barra"><i style="width:${Math.min(100, kcal / c.kcalMax * 100)}%" class="${kcal > c.kcalMax ? 'excede' : ''}"></i></div></div>
    <div class="campo"><label>Proteína: ${Math.round(prot)} de ${c.protMin}–${c.protMax} g</label><div class="barra"><i style="width:${Math.min(100, prot / c.protMax * 100)}%"></i></div></div>
    <p class="muted">Exemplo de 2.200 kcal: 160 g de proteína, ~230 g de carboidrato e 70 g de gordura.</p></section>
  <section class="card"><h2>Adicionar</h2>
    <div class="campo"><input type="text" id="f-nome" placeholder="Alimento ou refeição (ex.: almoço)"></div>
    <div class="grid2"><div class="campo"><input type="number" inputmode="numeric" id="f-kcal" placeholder="kcal"></div><div class="campo"><input type="number" inputmode="decimal" id="f-prot" placeholder="proteína (g)"></div></div>
    <div class="bts"><button data-a="add-comida">Adicionar</button>${ontem.length ? '<button class="sec" data-a="repetir-ontem">Repetir o dia anterior</button>' : ''}</div>
    ${S.favoritos.length ? `<p class="muted">Favoritos (toque para adicionar):</p><div class="chips">${S.favoritos.map((f, i) => `<button class="chip larga" data-a="add-fav" data-i="${i}">${h(f.n)} · ${f.k} kcal · ${f.p} g</button><button class="chip x" data-a="del-fav" data-i="${i}" aria-label="Remover favorito">✕</button>`).join('')}</div>` : ''}
  </section>
  <section class="card"><h2>Registrado</h2>${itens.length ? itens.map((x, i) => `<div class="linha"><span>${h(x.n)}<small>${x.k} kcal · ${x.p} g proteína</small></span><button class="mini sec" data-a="fav" data-i="${i}">☆</button><button class="mini sec" data-a="del-comida" data-i="${i}">✕</button></div>`).join('') : '<p class="muted">Nada registrado neste dia.</p>'}
    <p class="muted">☆ salva como favorito.</p></section>
  <section class="card"><h2>Água</h2><div class="campo"><label>${fmtN(ml / 1000, 2)} de ${fmtN(c.aguaMeta / 1000, 1)} L</label><div class="barra"><i style="width:${Math.min(100, ml / c.aguaMeta * 100)}%"></i></div></div>
    <div class="bts"><button class="sec" data-a="agua" data-v="250">+250 mL</button><button class="sec" data-a="agua" data-v="500">+500 mL</button><button class="sec" data-a="agua" data-v="-250">−250</button></div>
    <p class="muted">Beba mais em dias quentes e de treino. Use água de procedência segura.</p></section>
  <section class="card"><h2>Lembretes</h2><ul class="lista">
    <li>Creatina pode continuar: 3–5 g por dia.</li><li>Nada de termogênico, diurético ou chá "milagroso".</li>
    <li>Se o inchaço na barriga e as alterações no intestino continuarem, procure um médico.</li></ul></section>`;
}

// ---------- Mais ----------
let eventoInstalar = null;
function relatorio() {
  const hj = hoje(), ini7 = addD(hj, -6);
  const dias = Object.keys(S.dias).filter(d => d >= ini7 && d <= hj).sort();
  const prev = Object.keys(S.dias).filter(d => d >= addD(hj, -13) && d < ini7);
  const mp = ds => media(ds.map(d => S.dias[d].peso).filter(v => v != null));
  const p1 = mp(dias), p0 = mp(prev);
  const cint = serie('cintura');
  const sems = dias.map(d => semaforo(S.dias[d])).filter(Boolean);
  const cnt = k => sems.filter(x => x === k).length;
  const previstos = dias.filter(d => noPrograma(d) && !componentesDia(d).every(x => ['descanso', 'livre'].includes(x))).length;
  const feitos = dias.filter(d => teveTreino(S.dias[d]) || S.dias[d].concluido).length;
  const adiados = dias.filter(d => S.dias[d].modo === 'adiado').length;
  const sono = media(dias.map(d => S.dias[d].checkin && S.dias[d].checkin.sono).filter(v => v != null));
  const turnos = dias.filter(d => S.dias[d].checkin && S.dias[d].checkin.turno).length;
  const comidas = dias.filter(d => (S.dias[d].comida || []).length);
  const kcal = media(comidas.map(d => S.dias[d].comida.reduce((a, x) => a + (x.k || 0), 0)));
  const prot = media(comidas.map(d => S.dias[d].comida.reduce((a, x) => a + (x.p || 0), 0)));
  const agua = media(dias.map(d => S.dias[d].agua).filter(v => v));
  const dA = media(dias.map(d => S.dias[d].checkin && S.dias[d].checkin.dorAntes).filter(v => v != null));
  const dD = media(dias.map(d => S.dias[d].dorDepois).filter(v => v != null));
  const notas = dias.filter(d => S.dias[d].notas).map(d => `- ${br(d)}: ${S.dias[d].notas}`);
  const w = semanaDe(hj);
  const L = [];
  L.push(`KAKAU SHAPE 90 — Relatório de ${brAno(hj)} (últimos 7 dias)`);
  L.push(`Fase atual: ${S.fase} (${FASES[S.fase].nome}) · ${noPrograma(hj) ? (w === 0 ? 'Entrada' : 'Semana ' + w) + ' · Dia ' + diaN(hj) : 'fora do período do programa'}`);
  L.push(`Treinos: ${feitos} feitos de ${previstos} previstos; adiados: ${adiados}`);
  L.push(`Corrida: nível semana ${CORRIDA_PROG[S.corridaNivel]} da planilha (${descCorrida(CORRIDA_PROG[S.corridaNivel])}); sessões no verde neste nível: ${sessoesOk('corrida', CORRIDA_PROG[S.corridaNivel])}/2`);
  L.push(`Corda: ${S.fase < 2 ? 'ainda não liberada (Fase 1)' : CORDA[S.cordaNivel].rotulo}`);
  L.push(`Peso: média 7 dias ${fmtN(p1)} kg${p0 != null && p1 != null ? ` (semana anterior ${fmtN(p0)}; variação ${(p1 - p0 > 0 ? '+' : '') + fmtN(p1 - p0, 2)} kg)` : ''}`);
  L.push(`Cintura: ${cint.length ? `última ${fmtN(cint[cint.length - 1][1])} cm em ${br(cint[cint.length - 1][0])}; primeira ${fmtN(cint[0][1])} cm em ${br(cint[0][0])}` : 'sem registro'}`);
  L.push(`Dor lombar: antes ${fmtN(dA)} / depois ${fmtN(dD)} em média; semáforo: verde ${cnt('verde')}, amarelo ${cnt('amarelo')}, vermelho ${cnt('vermelho')}, emergência ${cnt('emergencia')}`);
  L.push(`Sono: média ${fmtN(sono)} h; dias de turno pesado: ${turnos}`);
  L.push(`Alimentação (${comidas.length} dias registrados): ${kcal == null ? '—' : Math.round(kcal)} kcal e ${prot == null ? '—' : Math.round(prot)} g de proteína por dia; água ${agua == null ? '—' : fmtN(agua / 1000, 1)} L`);
  L.push(`Metas: ${S.config.kcalMin}–${S.config.kcalMax} kcal, ${S.config.protMin}–${S.config.protMax} g de proteína`);
  if (notas.length) { L.push('Observações:'); L.push(...notas); }
  return L.join('\n');
}
function telaMais() {
  const f = S.fase, prox = f + 1, crit = CRITERIOS[prox] || [], marc = S.criterios[prox] || [];
  const todos = crit.length && crit.every((_, i) => marc.includes(i));
  const wHoje = semanaDe(hoje());
  return `<h1>Mais</h1>
  <section class="card"><h2>Fase e critérios</h2>
    <p>Fase atual: <b>${f} — ${FASES[f].nome}</b> (prevista para ${FASES[f].datas}).</p>
    ${crit.length ? `<p class="muted">Para entrar na Fase ${prox} (prevista a partir de ${FASES[prox].datas.split(' a ')[0]}), cumpra todos:</p>
      ${crit.map((t, i) => `<label class="chk"><input type="checkbox" data-c="criterio" data-f="${prox}" data-i="${i}" ${marc.includes(i) ? 'checked' : ''}> ${h(t)}</label>`).join('')}
      <button ${todos ? '' : 'disabled'} data-a="avancar-fase">Avançar para a Fase ${prox}</button>
      <p class="muted">Faltou um item: repita a última semana da fase. Estes são critérios práticos do programa, não testes clínicos nem liberação médica.${prox === 2 ? ' Antes da corda, a avaliação presencial da coluna é recomendada.' : ''}${prox === 4 ? ' Antes do preparo para o futebol, faça a avaliação presencial.' : ''}</p>`
      : '<p class="muted">Você está na última fase.</p>'}
    ${f > 1 ? '<button class="sec" data-a="voltar-fase">Voltar uma fase</button>' : ''}
    ${S.faseHist.length ? `<p class="muted">Histórico: ${S.faseHist.map(x => `Fase ${x.fase} em ${br(x.data)}`).join(' · ')}</p>` : ''}
  </section>
  <section class="card"><h2>Descarga antecipada</h2><p class="muted">As descargas programadas são nas semanas 6 (25–31/01) e 10 (22–28/02). Com cansaço persistente, antecipe uma para a semana atual.</p>
    ${wHoje >= 1 && wHoje <= 13 ? `<label class="chk"><input type="checkbox" data-c="descargaManual" ${S.descargaManual === wHoje ? 'checked' : ''}> Semana ${wHoje} em descarga</label>` : '<p class="muted">Disponível a partir da semana 1.</p>'}</section>
  <section class="card"><h2>Relatório para o ChatGPT ou o Gemini</h2><textarea id="rel" rows="9" readonly>${h(relatorio())}</textarea>
    <button data-a="copiar-rel">Copiar relatório</button></section>
  <section class="card"><h2>Cópia de segurança</h2>
    <p class="muted">Seus registros ficam só neste aparelho, neste navegador. Exporte um backup toda semana e antes de trocar de celular, limpar o navegador ou mudar o endereço do app.${S.ultimoBackup ? ` Último backup: ${new Date(S.ultimoBackup).toLocaleString('pt-BR')}.` : ' Nenhum backup feito ainda.'}</p>
    <div class="bts"><button data-a="exportar">Baixar arquivo de backup</button><button class="sec" data-a="copiar-backup">Copiar backup como texto</button></div>
    <p class="muted">Restaurar substitui os registros atuais pelos do backup.</p>
    <div class="bts"><label class="botao sec">Restaurar de arquivo<input type="file" accept=".json,application/json" data-c="restaurar-arquivo" hidden></label><button class="sec" data-a="restaurar-texto">Restaurar de texto colado</button></div>
  </section>
  <section class="card"><h2>Configurações</h2>
    <div class="grid2">
      <div class="campo"><label>Dor lombar habitual (0–10)</label><input type="number" min="0" max="10" data-c="cfg" data-k="dorHabitual" value="${S.config.dorHabitual}"></div>
      <div class="campo"><label>Meta de água (mL)</label><input type="number" step="250" data-c="cfg" data-k="aguaMeta" value="${S.config.aguaMeta}"></div>
      <div class="campo"><label>Calorias mínimas</label><input type="number" data-c="cfg" data-k="kcalMin" value="${S.config.kcalMin}"></div>
      <div class="campo"><label>Calorias máximas</label><input type="number" data-c="cfg" data-k="kcalMax" value="${S.config.kcalMax}"></div>
      <div class="campo"><label>Proteína mínima (g)</label><input type="number" data-c="cfg" data-k="protMin" value="${S.config.protMin}"></div>
      <div class="campo"><label>Proteína máxima (g)</label><input type="number" data-c="cfg" data-k="protMax" value="${S.config.protMax}"></div>
    </div>
    <label class="chk"><input type="checkbox" data-c="som" ${S.config.som ? 'checked' : ''}> Avisos sonoros nos cronômetros</label>
    <p class="muted">As metas só mudam quando você muda aqui. O app nunca altera sua meta de calorias sozinho.</p>
    ${eventoInstalar ? '<button data-a="instalar">Instalar o app neste celular</button>' : ''}
  </section>
  <section class="card"><h2>Segurança</h2><ul class="lista">
    <li><b>Verde:</b> dor leve ou igual à de sempre. Continue.</li>
    <li><b>Amarelo:</b> dor acima do habitual ou rigidez crescente. Reduza amplitude, carga, velocidade ou duração.</li>
    <li><b>Vermelho:</b> dor forte, pontada, dor nova descendo pela perna, dormência ou perda de força. Pare e procure avaliação.</li>
    <li><b>Emergência:</b> dormência na região genital ou entre as pernas, perda de controle da urina ou das fezes, dificuldade nova para urinar ou fraqueza que piora nas pernas. Atendimento imediato (pronto-socorro ou SAMU 192).</li></ul>
    <p class="muted">O app não faz diagnóstico nem substitui avaliação profissional.</p></section>
  <section class="card"><h2>Sobre</h2><p class="muted">Kakau Shape 90 · versão ${VERSAO}. Funciona sem internet depois de instalado. Sem anúncios, sem rastreadores; nenhum dado sai do aparelho.</p>
    <p class="muted">Os avisos sonoros tocam só com o app aberto e a tela ligada. Com a tela bloqueada, o tempo continua contando certo e é recuperado quando você volta.</p>
    <button class="perigo" data-a="apagar">Apagar todos os dados</button></section>`;
}

// ---------- Backup ----------
function textoBackup() { return JSON.stringify({ app: APP_ID, schema: SCHEMA, versao: VERSAO, exportadoEm: new Date().toISOString(), dados: Object.assign({}, S, { timer: null }) }, null, 1); }
function validarBackup(txt) {
  let o;
  try { o = JSON.parse(txt); } catch (e) { return [null, 'O arquivo não é um backup válido (texto ilegível).']; }
  if (!o || o.app !== APP_ID || !o.dados) return [null, 'Este arquivo não é um backup do Kakau Shape 90.'];
  if (typeof o.schema !== 'number' || o.schema > SCHEMA) return [null, 'Este backup é de uma versão mais nova do app. Atualize o app antes de restaurar.'];
  const d = o.dados;
  if (typeof d.dias !== 'object' || Array.isArray(d.dias) || ![1, 2, 3, 4].includes(d.fase)) return [null, 'O backup está incompleto ou danificado.'];
  if (Object.keys(d.dias).some(k => !/^\d{4}-\d{2}-\d{2}$/.test(k))) return [null, 'O backup tem datas inválidas.'];
  return [o, null];
}
function restaurar(txt) {
  const [o, erro] = validarBackup(txt);
  if (erro) { alert(erro); return; }
  const n = Object.keys(o.dados.dias).length;
  if (!confirm(`Restaurar o backup de ${new Date(o.exportadoEm).toLocaleString('pt-BR')} com ${n} dias registrados? Os registros atuais serão substituídos.`)) return;
  try { localStorage.setItem(CHAVE + '.antes-restaurar', JSON.stringify(S)); } catch (e) {}
  S = migrar(o.dados); S.timer = null; salvar(); render(); toast('Backup restaurado.');
}

// ---------- Ações ----------
function marcarCardio(s, c, extra) {
  const r = dia(s); r.cardio = r.cardio || {};
  r.cardio[c] = Object.assign({ ok: 1, em: Date.now() }, extra || {});
}
function extraCorrida(s) { return { sem: linhaCorridaDia(s), nivel: CORRIDA_PROG[S.corridaNivel] }; }
function extraCorda(s) { return { nivel: S.cordaNivel, nivelObj: linhaCordaDia(s) }; }

function abrirModal(html) { const m = document.getElementById('modal'); m.querySelector('.caixa').innerHTML = html; m.hidden = false; }
function fecharModal() { document.getElementById('modal').hidden = true; }

function acao(a, ds, el) {
  const s = ui.data;
  switch (a) {
    case 'aba': ui.aba = ds.aba; render(); window.scrollTo(0, 0); return;
    case 'dia': ui.data = addD(s, Number(ds.n)); render(); return;
    case 'ir': ui.data = ds.d; ui.aba = 'hoje'; render(); window.scrollTo(0, 0); return;
    case 'ir-hoje': ui.data = hoje() < PROGRAMA.inicio ? PROGRAMA.inicio : hoje(); render(); return;
    case 'recup': { const r = dia(s); r.checkin = r.checkin || {}; r.checkin.recup = Number(ds.v); break; }
    case 'modo': { const r = dia(s); r.modo = ds.v === 'normal' ? undefined : ds.v; break; }
    case 'p24': { const r = dia(ds.d); if (ds.v === 'nao') { r.ok24 = true; r.piorou24h = false; } else { r.ok24 = false; r.piorou24h = true; } break; }
    case 'serie': {
      const r = dia(s); r.series = r.series || {};
      const v = r.series[ds.k];
      if (v && v.f) {
        const [comp, id, i] = ds.k.split(':');
        const seg = Number(ds.seg);
        abrirModal(`<h2>${h(EX[id] ? EX[id].nome : id)}</h2><p class="muted">Série ${Number(i) + 1}</p>
          ${seg ? '' : `<div class="stepper"><button data-a="reps-mais" data-v="-1">−</button><b id="reps-v">${v.r}</b><button data-a="reps-mais" data-v="1">+</button></div>`}
          <div class="bts">${seg ? '' : `<button data-a="reps-salvar" data-k="${ds.k}">Salvar</button>`}<button class="sec" data-a="serie-desmarcar" data-k="${ds.k}">Desmarcar</button><button class="sec" data-a="fechar">Fechar</button></div>`);
        return;
      }
      r.series[ds.k] = { f: 1, r: Number(ds.reps) || 0 };
      salvar(); render();
      iniciarDescanso(Number(ds.desc) || 60, s);
      return;
    }
    case 'reps-mais': { const b = document.getElementById('reps-v'); b.textContent = Math.max(0, Number(b.textContent) + Number(ds.v)); return; }
    case 'reps-salvar': { const r = dia(s); r.series[ds.k].r = Number(document.getElementById('reps-v').textContent); fecharModal(); break; }
    case 'serie-desmarcar': { const r = dia(s); delete r.series[ds.k]; fecharModal(); break; }
    case 'fechar': fecharModal(); return;
    case 'crono-serie': {
      const n = Number(ds.n), seg = Number(ds.seg), lado = ds.lado === '1', desc = Number(ds.desc), r = diaLer(s), ser = r.series || {};
      const segs = [{ l: 'Prepare-se', s: 5 }];
      const pend = [];
      for (let i = 0; i < n; i++) if (!(ser[`${ds.comp}:${ds.id}:${i}`] || {}).f) pend.push(i);
      if (!pend.length) { toast('Todas as séries já estão marcadas.'); return; }
      pend.forEach((i, j) => {
        const m = { tipo: 'serie', k: `${ds.comp}:${ds.id}:${i}`, seg };
        if (lado) { segs.push({ l: `Série ${i + 1}/${n} — lado esquerdo`, s: seg, tipo: 'corre' }, { l: 'Troca de lado', s: 5 }, { l: `Série ${i + 1}/${n} — lado direito`, s: seg, tipo: 'corre', m }); }
        else segs.push({ l: `Série ${i + 1}/${n}`, s: seg, tipo: 'corre', m });
        if (j < pend.length - 1) segs.push({ l: 'Descanso', s: desc, tipo: 'anda' });
      });
      iniciarTimer(EX[ds.id].nome, segs, s, null); return;
    }
    case 'crono-corrida': { const row = Number(ds.row); iniciarTimer(`Corrida — semana ${row}`, segCorrida(row), s, { c: 'corrida', extra: extraCorrida(s) }); return; }
    case 'crono-caminhada': iniciarTimer('Caminhada', [{ l: 'Caminhada', s: Number(ds.min) * 60, tipo: 'anda' }], s, { c: 'caminhada' }); return;
    case 'crono-001': iniciarTimer('Caminhada — Treino 001', [{ l: 'Caminhada leve (aquecimento)', s: 300, tipo: 'anda' }, { l: 'Caminhada em ritmo confortável', s: 1200, tipo: 'anda' }, { l: 'Caminhada leve (recuperação)', s: 300, tipo: 'anda' }], s, { c: 'caminhada' }); return;
    case 'crono-corda': { const L = linhaCordaDia(s); iniciarTimer(`Corda — ${L.rotulo}`, segCorda(L), s, { c: 'corda', extra: extraCorda(s) }); return; }
    case 'feito-cardio': {
      const r = diaLer(s), c = r.cardio && r.cardio[ds.c];
      if (c && c.ok) { if (!confirm('Desmarcar como feita?')) return; delete dia(s).cardio[ds.c]; break; }
      marcarCardio(s, ds.c, ds.c === 'corrida' ? extraCorrida(s) : ds.c === 'corda' ? extraCorda(s) : null); break;
    }
    case 'pular-corda': { const r = dia(s); r.cardio = r.cardio || {}; r.cardio.corda = { pulado: 1 }; break; }
    case 'avancar-corrida': if (!confirm('Avançar a corrida para a próxima semana da planilha?')) return; S.corridaNivel++; break;
    case 'avancar-corda': if (!confirm('Avançar a corda para o próximo nível?')) return; S.cordaNivel++; break;
    case 'agua': { const r = dia(s); r.agua = Math.max(0, (r.agua || 0) + Number(ds.v)); break; }
    case 'concluir': { const r = dia(s); r.concluido = !r.concluido; if (r.concluido) toast('Dia concluído. Constância é o que dá resultado.'); break; }
    case 'add-comida': {
      const n = document.getElementById('f-nome').value.trim(), k = num(document.getElementById('f-kcal').value), p = num(document.getElementById('f-prot').value);
      if (!n || k == null) { toast('Preencha o nome e as calorias.'); return; }
      const r = dia(s); r.comida = r.comida || []; r.comida.push({ n, k: Math.round(k), p: Math.round(p || 0) }); break;
    }
    case 'del-comida': { const r = dia(s); r.comida.splice(Number(ds.i), 1); break; }
    case 'fav': { const x = diaLer(s).comida[Number(ds.i)]; if (!S.favoritos.some(f => f.n === x.n && f.k === x.k)) S.favoritos.push({ ...x }); toast('Salvo nos favoritos.'); break; }
    case 'add-fav': { const r = dia(s); r.comida = r.comida || []; r.comida.push({ ...S.favoritos[Number(ds.i)] }); break; }
    case 'del-fav': if (!confirm('Remover este favorito?')) return; S.favoritos.splice(Number(ds.i), 1); break;
    case 'repetir-ontem': { const r = dia(s); r.comida = (r.comida || []).concat((diaLer(addD(s, -1)).comida || []).map(x => ({ ...x }))); break; }
    case 'avancar-fase': {
      const prox = S.fase + 1;
      if (!confirm(`Confirma que cumpriu todos os critérios e quer avançar para a Fase ${prox} — ${FASES[prox].nome}?`)) return;
      S.fase = prox; S.faseHist.push({ fase: prox, data: hoje() });
      const r = S.dias[hoje()]; if (r && !teveTreino(r)) r.fase = prox;
      toast(`Fase ${prox} liberada.`); break;
    }
    case 'voltar-fase': if (!confirm(`Voltar para a Fase ${S.fase - 1}?`)) return; S.fase--; S.faseHist.push({ fase: S.fase, data: hoje(), voltou: true }); break;
    case 'copiar-rel': copiar(document.getElementById('rel').value, 'Relatório copiado.'); return;
    case 'exportar': {
      const blob = new Blob([textoBackup()], { type: 'application/json' });
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = `kakau-shape-90-backup-${hoje()}.json`; document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      S.ultimoBackup = Date.now(); break;
    }
    case 'copiar-backup': copiar(textoBackup(), 'Backup copiado. Cole num lugar seguro (ex.: e-mail para você mesmo).'); S.ultimoBackup = Date.now(); break;
    case 'restaurar-texto': abrirModal('<h2>Restaurar de texto</h2><p class="muted">Cole o texto completo do backup.</p><textarea id="txt-backup" rows="8"></textarea><div class="bts"><button data-a="restaurar-colado">Restaurar</button><button class="sec" data-a="fechar">Cancelar</button></div>'); return;
    case 'restaurar-colado': { const t = document.getElementById('txt-backup').value; fecharModal(); restaurar(t); return; }
    case 'instalar': if (eventoInstalar) { eventoInstalar.prompt(); eventoInstalar = null; } return;
    case 'apagar': {
      if (!confirm('Apagar TODOS os registros deste aparelho? Faça um backup antes.')) return;
      const t = prompt('Para confirmar, digite APAGAR');
      if (t !== 'APAGAR') { toast('Nada foi apagado.'); return; }
      S = padrao(); salvar(); render(); toast('Dados apagados.'); return;
    }
    case 't-pausar': S.timer.pausadoEm = Date.now(); salvar(); tick(); return;
    case 't-retomar': audioPronto(); S.timer.pausaTotal += Date.now() - S.timer.pausadoEm; S.timer.pausadoEm = null; salvar(); manterTela(true); tick(); return;
    case 't-pular': { const p = tPos(S.timer); S.timer.inicio -= Math.ceil(p.resta * 1000); salvar(); tick(); return; }
    case 't-reiniciar': if (!confirm('Reiniciar o cronômetro do começo?')) return; Object.assign(S.timer, { inicio: Date.now(), pausadoEm: null, pausaTotal: 0, fim: false }); ultimoIdx = 0; salvar(); manterTela(true); tick(); return;
    case 't-encerrar': if (!S.timer.fim && !S.timer.descanso && !confirm('Encerrar o cronômetro? As etapas já concluídas ficam registradas.')) return; S.timer = null; manterTela(false); salvar(); tick(); render(); return;
    case 'atualizar': if (navigator.serviceWorker && navigator.serviceWorker.waiting) navigator.serviceWorker.waiting.postMessage('pular'); else location.reload(); return;
    default: return;
  }
  salvar(); render();
}

function copiar(txt, msg) {
  const ok = () => toast(msg);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, () => fallback());
  else fallback();
  function fallback() { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('Não foi possível copiar.'); } t.remove(); }
}

function mudanca(el) {
  const c = el.dataset.c, s = ui.data;
  switch (c) {
    case 'sono': case 'dorAntes': { const r = dia(s); r.checkin = r.checkin || {}; r.checkin[c] = num(el.value); break; }
    case 'turno': case 'doente': { const r = dia(s); r.checkin = r.checkin || {}; r.checkin[c] = el.checked; break; }
    case 'peso': case 'cintura': case 'dorDepois': { const r = dia(s); const v = num(el.value); if (v == null) delete r[c]; else r[c] = v; break; }
    case 'notas': dia(s).notas = el.value; break;
    case 'item': { const r = dia(s); r.itens = r.itens || {}; r.itens[el.dataset.k] = el.checked; break; }
    case 'sinal': {
      const r = dia(s); r.lombar = r.lombar || {}; const g = el.dataset.g, i = Number(el.dataset.i);
      const l = new Set(r.lombar[g] || []); el.checked ? l.add(i) : l.delete(i); r.lombar[g] = [...l];
      if (g === 'emerg' && el.checked) setTimeout(() => alert('Sinal de emergência: procure atendimento médico imediato (pronto-socorro ou SAMU 192). Não continue o treino.'), 50);
      break;
    }
    case 'troca': { const r = dia(s); if (el.value) r.troca = el.value.split(','); else delete r.troca; break; }
    case 'criterio': { const f = el.dataset.f, i = Number(el.dataset.i); const l = new Set(S.criterios[f] || []); el.checked ? l.add(i) : l.delete(i); S.criterios[f] = [...l]; break; }
    case 'descargaManual': S.descargaManual = el.checked ? semanaDe(hoje()) : null; break;
    case 'cfg': { const v = num(el.value); if (v != null) S.config[el.dataset.k] = v; break; }
    case 'som': S.config.som = el.checked; if (el.checked) audioPronto(); break;
    case 'restaurar-arquivo': { const f = el.files && el.files[0]; if (!f) return; f.text().then(restaurar); el.value = ''; return; }
    default: return;
  }
  salvar(); render();
}

// ---------- Início ----------
function iniciar() {
  carregar();
  ui.data = hoje() < PROGRAMA.inicio ? PROGRAMA.inicio : hoje();
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) { if (b.dataset.a === 'aba') { ui.aba = b.dataset.aba; render(); window.scrollTo(0, 0); return; } acao(b.dataset.a, b.dataset, b); }
  });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.c) mudanca(e.target); });
  document.getElementById('modal').addEventListener('click', e => { if (e.target.id === 'modal') fecharModal(); });
  setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); if (S.timer && !S.timer.fim && !S.timer.pausadoEm) manterTela(true); } });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); eventoInstalar = e; if (ui.aba === 'mais') render(); });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').then(reg => {
      const avisar = () => { const b = document.getElementById('atualizacao'); if (b) b.hidden = false; };
      if (reg.waiting && navigator.serviceWorker.controller) avisar();
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) avisar(); }); });
    }).catch(() => {});
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!recarregou) { recarregou = true; location.reload(); } });
  }
  render();
}
document.addEventListener('DOMContentLoaded', iniciar);
