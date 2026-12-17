// KAKAU SHAPE 90 — dados do protocolo (fonte: Projeto Shape 90 dias, V5 revisada).
// Não altere exercícios, séries ou progressões sem autorização do Kakau.
'use strict';

const PROGRAMA = {
  inicio: '2026-12-18',      // Dia 1 (sexta) — fim de semana de entrada
  semana1: '2026-12-21',     // segunda da semana 1
  dia90: '2027-03-17',       // encerramento dos 90 dias
  fimSemana13: '2027-03-21', // encerramento da semana 13
  semanasDescarga: [6, 10],
};

const FASES = {
  1: { nome: 'Reconstrução', semanas: '1–2', datas: '21/12 a 03/01', rir: '3–4', descanso: 75, descansoTxt: '60–90 s' },
  2: { nome: 'Fortalecimento', semanas: '3–4', datas: '04/01 a 17/01', rir: '3', descanso: 75, descansoTxt: '60–90 s' },
  3: { nome: 'Desenvolvimento', semanas: '5–8', datas: '18/01 a 14/02', rir: '2–3', descanso: 90, descansoTxt: '60–120 s' },
  4: { nome: 'Evolução atlética', semanas: '9–13', datas: '15/02 a 21/03', rir: '2–3', descanso: 105, descansoTxt: '90–120 s' },
};

// Instruções curtas de execução
const EX = {
  agach_cadeira: { nome: 'Agachamento até a cadeira', instr: 'Pés na largura do quadril. Leve o quadril para trás até tocar a cadeira, sem sentar de vez, e suba empurrando o chão.' },
  flexao_incl: { nome: 'Flexão inclinada', instr: 'Mãos numa mesa ou bancada firme, corpo reto da cabeça aos pés. Desça o peito até perto da borda e empurre.' },
  remada_mochila: { nome: 'Remada unilateral com mochila', instr: 'Uma mão e um joelho apoiados na cadeira, costas retas. Puxe a mochila até a cintura com o cotovelo junto ao corpo e desça devagar.' },
  ponte: { nome: 'Ponte de glúteos', instr: 'Deitado de costas, joelhos dobrados. Contraia o glúteo e suba o quadril até alinhar joelhos e ombros, sem arquear a lombar.' },
  panturrilha: { nome: 'Elevação de panturrilhas', instr: 'Em pé, apoiado na parede. Suba na ponta dos pés e desça devagar.' },
  afundo_apoio: { nome: 'Afundo para trás com apoio', instr: 'Segure numa cadeira. Dê um passo para trás e desça até o joelho de trás chegar perto do chão; volte empurrando com a perna da frente.' },
  flexao_incl_fechada: { nome: 'Flexão inclinada fechada', instr: 'Como a flexão inclinada, com as mãos na largura dos ombros e os cotovelos rentes ao corpo.' },
  ponte_afastada: { nome: 'Ponte com pés afastados', instr: 'Ponte de glúteos com os pés mais longe do quadril, para trabalhar o posterior da coxa.' },
  remada_apoiada: { nome: 'Remada unilateral apoiada', instr: 'Mão e joelho na cadeira, costas retas. Puxe o peso até a cintura e desça devagar.' },
  panturrilha_lenta: { nome: 'Panturrilha com descida lenta', instr: 'Suba com as duas pernas e desça em 3–4 s usando uma perna só. Apoie-se na parede.' },
  agach_livre: { nome: 'Agachamento livre', instr: 'Pés na largura do quadril, peito aberto. Desça até onde mantém a lombar neutra e suba empurrando o chão.' },
  flexao_incl_chao: { nome: 'Flexão inclinada ou no chão', instr: 'Use a altura que permita as repetições com corpo reto. Desça controlando e empurre.' },
  remada_unilateral: { nome: 'Remada unilateral', instr: 'Mão e joelho apoiados, costas retas. Puxe o peso até a cintura e desça devagar.' },
  afundo_tras: { nome: 'Afundo para trás', instr: 'Passo para trás, desça até o joelho de trás chegar perto do chão e volte com a perna da frente. Use apoio se precisar.' },
  desenv_sentado: { nome: 'Desenvolvimento de ombros sentado', instr: 'Garrafas ou halteres na altura dos ombros. Empurre para cima sem arquear a lombar e desça devagar.' },
  ponte_unilateral: { nome: 'Ponte unilateral', instr: 'Ponte com um pé no chão e a outra perna estendida. Suba sem girar o quadril.' },
  aducao_deitado: { nome: 'Adução de quadril deitado', instr: 'Deitado de lado, perna de cima dobrada à frente. Suba a perna de baixo, esticada, e desça devagar. Trabalha a parte interna da coxa.' },
  agach_mochila: { nome: 'Agachamento com mochila', instr: 'Mochila carregada na frente do peito ou nas costas. Mesma técnica do agachamento livre.' },
  flexao: { nome: 'Flexão de braços', instr: 'Mãos no chão um pouco além dos ombros, corpo reto. Desça o peito perto do chão e empurre.' },
  flexao_joelhos_desliz: { nome: 'Flexão de joelhos deslizando os calcanhares', instr: 'Em ponte, calcanhares sobre uma toalha no piso liso. Estique e dobre os joelhos deslizando, sem baixar o quadril. Comece com amplitude curta.' },
  panturrilha_unilateral: { nome: 'Panturrilha unilateral com apoio', instr: 'Uma perna só, apoiado na parede. Suba alto e desça devagar.' },
  afundo_carga: { nome: 'Afundo com carga leve', instr: 'Afundo para trás segurando mochila ou garrafas. Tronco reto.' },
  desenv: { nome: 'Desenvolvimento de ombros', instr: 'Empurre o peso acima da cabeça sem arquear a lombar; contraia o abdômen.' },
  agach_carga: { nome: 'Agachamento com carga', instr: 'Agachamento com mochila ou halteres. Mantenha a lombar neutra.' },
  flexao_prog: { nome: 'Flexão de braços com progressão', instr: 'Deixe mais difícil com pés elevados ou descida mais lenta (3 s).' },
  remada_carga: { nome: 'Remada unilateral com carga', instr: 'Remada com mais peso, costas retas, sem girar o tronco.' },
  flexao_desliz: { nome: 'Flexão deslizante dos joelhos', instr: 'Em ponte, calcanhares sobre toalha. Estique e dobre os joelhos sem baixar o quadril.' },
  panturrilha_unilateral_sem: { nome: 'Panturrilha unilateral', instr: 'Uma perna só, com apoio. Suba alto e desça devagar.' },
  bulgaro: { nome: 'Agachamento búlgaro (pé de trás elevado)', instr: 'Pé de trás no sofá ou cadeira. Desça na vertical com o tronco firme. Se não tolerar, volte ao afundo para trás.' },
  ponte_unilateral_carga: { nome: 'Ponte unilateral com carga leve', instr: 'Ponte unilateral com um peso leve sobre o quadril.' },
  prancha_adutores: { nome: 'Prancha lateral para adutores, adaptada', instr: 'De lado, com a perna de cima apoiada no banco ou sofá e a de baixo livre. Sustente o quadril elevado. Se não tolerar, volte à adução deitado.' },
  // Core
  contracao: { nome: 'Contração abdominal profunda', instr: 'Deitado, contraia o abdômen como se fosse levar um soco, sem prender a respiração.' },
  deadbug: { nome: 'Extensão alternada de braços e pernas deitado', instr: 'Deitado de costas, braços para cima e joelhos a 90°. Estenda um braço e a perna oposta sem a lombar sair do chão.' },
  birddog: { nome: 'Extensão alternada em quatro apoios', instr: 'Em quatro apoios, estenda um braço e a perna oposta, segure 3 s, sem girar o quadril.' },
  prancha_adapt: { nome: 'Prancha frontal adaptada', instr: 'Antebraços e joelhos no chão, corpo reto dos joelhos à cabeça. Abdômen firme, respire.' },
  prancha_lat_adapt: { nome: 'Prancha lateral adaptada', instr: 'De lado, antebraço e joelhos no chão. Suba o quadril e mantenha alinhado.' },
  prancha: { nome: 'Prancha frontal', instr: 'Antebraços e pontas dos pés, corpo reto. Use a versão com joelhos se incomodar.' },
  prancha_lat: { nome: 'Prancha lateral', instr: 'Antebraço e pés, quadril elevado e alinhado. Use a versão com joelhos se incomodar.' },
  deadbug_pausa: { nome: 'Extensão alternada deitado com pausa', instr: 'Como a extensão alternada deitado, segurando 2–3 s na posição estendida.' },
  prancha_toque: { nome: 'Prancha com toque alternado nos ombros', instr: 'Prancha com braços estendidos e pés afastados. Toque o ombro oposto sem balançar o quadril.' },
  transporte: { nome: 'Transporte unilateral de mochila', instr: 'Carregue a mochila com uma mão só, caminhando com o tronco reto, sem inclinar para o lado.' },
  deadbug_pressao: { nome: 'Extensão alternada deitado com pressão mão-joelho', instr: 'Empurre uma mão contra o joelho oposto enquanto estende o outro braço e a outra perna.' },
  // Mobilidade
  gato: { nome: 'Gato-camelo', instr: 'Em quatro apoios, arredonde e depois estenda a coluna devagar, sem forçar.' },
  rot_toracica: { nome: 'Rotação torácica deitado', instr: 'Deitado de lado, joelhos dobrados. Abra o braço de cima para o outro lado, girando o tronco.' },
  flexores_quadril: { nome: 'Alongamento dos flexores do quadril', instr: 'Ajoelhado, um pé à frente. Contraia o glúteo e leve o quadril levemente à frente.' },
  tornozelo: { nome: 'Mobilidade de tornozelo', instr: 'Pé à frente perto da parede. Leve o joelho em direção à parede sem tirar o calcanhar do chão.' },
  // Futebol
  equilibrio: { nome: 'Equilíbrio em uma perna', instr: 'Fique em uma perna, joelho levemente dobrado.' },
  desloc_lateral: { nome: 'Deslocamento lateral controlado', instr: 'Passos laterais rápidos e baixos, sem cruzar os pés.' },
  aceleracao: { nome: 'Corrida curta com aceleração moderada', instr: 'Acelere até ritmo moderado em 20 m. Nunca no máximo.' },
  mudanca_dir: { nome: 'Mudança de direção controlada', instr: 'Corra, freie e mude de direção com controle.' },
  conducao: { nome: 'Condução de bola', instr: 'Conduza a bola em ritmo leve.' },
};

// Formato: [id, séries, alvo (texto), reps padrão, opções]
// opções: lado:true (por lado/perna/braço), seg:N (sustentação em segundos)
const FORCA = {
  1: {
    A: [['agach_cadeira', 2, '12', 12], ['flexao_incl', 2, '10', 10], ['remada_mochila', 2, '12 por braço', 12, { lado: true }], ['ponte', 2, '12', 12], ['panturrilha', 2, '15', 15]],
    B: [['afundo_apoio', 2, '8 por perna', 8, { lado: true }], ['flexao_incl_fechada', 2, '10', 10], ['ponte_afastada', 2, '10', 10], ['remada_apoiada', 2, '12 por braço', 12, { lado: true }], ['panturrilha_lenta', 2, '8 por perna', 8, { lado: true }]],
  },
  2: {
    A: [['agach_livre', 3, '12', 12], ['flexao_incl_chao', 3, '8–12', 10], ['remada_mochila', 3, '12 por braço', 12, { lado: true }], ['ponte_afastada', 2, '12', 12], ['panturrilha', 2, '15', 15]],
    B: [['afundo_tras', 2, '10 por perna', 10, { lado: true }], ['desenv_sentado', 2, '10', 10], ['remada_unilateral', 3, '12 por braço', 12, { lado: true }], ['ponte_unilateral', 2, '8 por perna', 8, { lado: true }], ['aducao_deitado', 2, '10 por lado', 10, { lado: true }]],
  },
  3: {
    A: [['agach_mochila', 3, '10–12', 11], ['flexao', 3, '10–15', 12], ['remada_unilateral', 3, '10–12', 11, { lado: true }], ['flexao_joelhos_desliz', 2, '8–10', 9], ['panturrilha_unilateral', 2, '12 por perna', 12, { lado: true }]],
    B: [['afundo_carga', 3, '10 por perna', 10, { lado: true }], ['desenv', 3, '10', 10], ['remada_unilateral', 3, '10–12', 11, { lado: true }], ['ponte_unilateral', 2, '12 por perna', 12, { lado: true }], ['aducao_deitado', 2, '12 por lado', 12, { lado: true }]],
  },
  4: {
    A: [['agach_carga', 3, '10–12', 11], ['flexao_prog', 3, '10–12', 11], ['remada_carga', 3, '12', 12, { lado: true }], ['flexao_desliz', 3, '8–12', 10], ['panturrilha_unilateral_sem', 2, '15 por perna', 15, { lado: true }]],
    B: [['bulgaro', 3, '8 por perna', 8, { lado: true }], ['desenv', 3, '10–12', 11], ['remada_unilateral', 3, '12', 12, { lado: true }], ['ponte_unilateral_carga', 2, '12 por perna', 12, { lado: true }], ['prancha_adutores', 2, '15 s por lado', 0, { lado: true, seg: 15 }]],
  },
};

const CORE = {
  1: { nota: '3x por semana. Descanso 30–45 s. 12–20 min.', escolher: null, ex: [
    ['contracao', 3, '15 s', 0, { seg: 15 }], ['deadbug', 2, '6 por lado', 6, { lado: true }], ['birddog', 2, '6 por lado (segura 3 s)', 6, { lado: true }],
    ['prancha_adapt', 2, '15 s', 0, { seg: 15 }], ['prancha_lat_adapt', 2, '15 s por lado', 0, { seg: 15, lado: true }]] },
  2: { nota: 'Faça 2 exercícios por sessão, alternando ao longo da semana. Volte à versão adaptada se incomodar.', escolher: 2, ex: [
    ['deadbug', 2, '8 por lado', 8, { lado: true }], ['birddog', 2, '8 por lado', 8, { lado: true }],
    ['prancha', 2, '20–30 s', 0, { seg: 20 }], ['prancha_lat', 2, '20 s por lado', 0, { seg: 20, lado: true }]] },
  3: { nota: 'Faça 2 a 3 exercícios por sessão, alternando.', escolher: 3, ex: [
    ['prancha', 2, '30–45 s', 0, { seg: 30 }], ['prancha_lat', 2, '25–35 s por lado', 0, { seg: 25, lado: true }], ['deadbug_pausa', 2, '8 por lado', 8, { lado: true }],
    ['prancha_toque', 2, '8 por lado', 8, { lado: true }], ['transporte', 2, '20–30 s por lado', 0, { seg: 20, lado: true }]] },
  4: { nota: 'Faça 2 a 3 exercícios por sessão, 3x por semana.', escolher: 3, ex: [
    ['prancha', 2, '45–60 s', 0, { seg: 45 }], ['prancha_lat', 2, '30–45 s por lado', 0, { seg: 30, lado: true }], ['prancha_toque', 2, '12 por lado', 12, { lado: true }],
    ['transporte', 2, '30–40 s por lado', 0, { seg: 30, lado: true }], ['deadbug_pressao', 2, '8 por lado', 8, { lado: true }]] },
};

const MOBILIDADE = [['gato', '8 repetições suaves'], ['rot_toracica', '8 por lado'], ['flexores_quadril', '2 × 20 s por lado'], ['tornozelo', '10 por lado']];

const FUTEBOL = [['equilibrio', '2 × 30 s por lado'], ['desloc_lateral', '3 × 15 s'], ['aceleracao', '4 × 20 m'], ['mudanca_dir', '3 × 20 s'], ['conducao', '5–10 min']];

const TREINO15 = [['Mobilidade suave', '3 min'], ['Agachamento até a cadeira', '2 × 10'], ['Flexão inclinada', '2 × 10'], ['Extensão em quatro apoios', '2 × 6 por lado'], ['Prancha adaptada', '2 × 15 s']];

// Corrida: sem = semana da planilha. n blocos de (corre min + anda min). especial = segmentos próprios.
const CORRIDA = {
  1: { n: 6, c: 1, a: 2 }, 2: { n: 8, c: 1, a: 2 }, 3: { n: 4, c: 2, a: 2 }, 4: { n: 4, c: 3, a: 2 }, 5: { n: 4, c: 4, a: 2 },
  6: { n: 3, c: 3, a: 2, descarga: true }, 7: { n: 3, c: 5, a: 2 }, 8: { n: 2, c: 8, a: 2 }, 9: { n: 2, c: 10, a: 2 },
  10: { n: 2, c: 7, a: 2, descarga: true }, 11: { n: 2, c: 11, a: 2 },
  12: { especial: [['Corrida', 15], ['Caminhada', 2], ['Corrida', 8], ['Caminhada', 2]] },
  13: { especial: [['Corrida contínua (25 min só se 20 for fácil)', 20]] },
};
const CORRIDA_PROG = [1, 2, 3, 4, 5, 7, 8, 9, 11, 12, 13]; // níveis de progressão (sem as descargas)

const CORDA = [
  { rotulo: 'Semanas 3–4', n: 6, on: 20, off: 40, desde: 3 },
  { rotulo: 'Semana 5', n: 6, on: 30, off: 30, desde: 5 },
  { rotulo: 'Semanas 7–8', n: 8, on: 30, off: 30, desde: 7 },
  { rotulo: 'Semana 9', n: 10, on: 30, off: 30, desde: 9 },
  { rotulo: 'Semanas 11–12', n: 10, on: 35, off: 30, desde: 11 },
  { rotulo: 'Semana 13', n: 12, on: 35, off: 30, desde: 13 },
];
const CORDA_DESCARGA = { 6: { rotulo: 'Semana 6 (descarga)', n: 3, on: 20, off: 40 }, 10: { rotulo: 'Semana 10 (descarga)', n: 6, on: 20, off: 40 } };

// Cronograma: dia da semana (0=dom) -> componentes
const AGENDA = {
  1: { 1: ['forcaA', 'core'], 2: ['caminhada', 'mobilidade'], 3: ['corrida', 'core'], 4: ['caminhada', 'mobilidade'], 5: ['forcaB', 'core'], 6: ['corrida'], 0: ['descanso'] },
  2: { 1: ['corrida'], 2: ['forcaA', 'core'], 3: ['descansoMob'], 4: ['corrida', 'core'], 5: ['forcaB', 'core'], 6: ['corda', 'mobilidade'], 0: ['descanso'] },
  3: { 1: ['corrida', 'corda'], 2: ['forcaA', 'core'], 3: ['descanso'], 4: ['corrida', 'core'], 5: ['forcaB', 'core'], 6: ['livre'], 0: ['livre'] },
  4: { 1: ['corrida', 'corda'], 2: ['forcaA', 'core'], 3: ['descanso'], 4: ['corrida', 'core'], 5: ['forcaB', 'core'], 6: ['livre', 'futebol'], 0: ['livre'] },
};
const ENTRADA = { '2026-12-18': ['treino001'], '2026-12-19': ['caminhada', 'mobilidade'], '2026-12-20': ['descanso'] };

const COMPONENTES = {
  forcaA: 'Força A', forcaB: 'Força B', core: 'Core', corrida: 'Corrida/caminhada', caminhada: 'Caminhada 30 min',
  mobilidade: 'Mobilidade', descanso: 'Descanso', descansoMob: 'Descanso ou mobilidade (10 min)', corda: 'Corda (opcional)',
  livre: 'Livre (caminhada ou futebol leve opcional)', futebol: 'Preparo para o futebol (opcional)', treino001: 'Treino 001 — O retorno', treino15: 'Treino de 15 minutos',
};

const CRITERIOS = {
  2: ['Caminhar 30 min de forma confortável', 'Completar 2 corridas da semana 2 no verde', 'Fazer 2 × 12 agachamentos até a cadeira', 'Sustentar 2 × 15 s de prancha adaptada', 'Lombar sem piora persistente'],
  3: ['Completar 4 × 3 min de corrida', 'Fazer 3 × 10 agachamentos com boa técnica', 'Sustentar 2 × 25 s de prancha frontal (pode ser adaptada)', 'Fazer 15 elevações de panturrilha com as duas pernas', 'Recuperar-se entre sessões sem cansaço excessivo'],
  4: ['Completar 2 blocos de 8 min de corrida confortável', 'Sustentar 30 s de prancha lateral por lado', 'Fazer 12 elevações de panturrilha com uma perna, com apoio', 'Fazer agachamento e afundo sem piora dos sintomas', 'Sem dor articular crescente nem sinais nos nervos (dormência, formigamento, perda de força)'],
};

const SEMAFORO_SINAIS = {
  amarelo: ['Rigidez crescente', 'Desconforto nas articulações'],
  vermelho: ['Dor forte ou pontada aguda', 'Dor nova descendo pela perna', 'Dormência', 'Perda de força'],
  emergencia: ['Dormência na região genital ou entre as pernas', 'Perda de controle da urina ou das fezes', 'Dificuldade nova para urinar', 'Fraqueza que piora nas pernas'],
};
