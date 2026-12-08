import { auth } from "./firebase";

// ===== Chamadas ao servidor (/api/intervals) =====

async function chamarApiIntervals(opcoes = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Faça login primeiro.");

  const token = await user.getIdToken();
  const resposta = await fetch("/api/intervals", {
    ...opcoes,
    headers: {
      ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`
    }
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.error || "Erro ao comunicar com o Intervals.icu.");
  }

  return dados;
}

const acao = (corpo) =>
  chamarApiIntervals({ method: "POST", body: JSON.stringify(corpo) });

export function obterStatusIntervals() {
  return chamarApiIntervals(); // { conectado, atletaNome }
}

export function conectarIntervals(apiKey) {
  return acao({ acao: "conectar", apiKey });
}

export function desconectarIntervals() {
  return acao({ acao: "desconectar" });
}

// treino = { id, data: "2026-12-08", nome, descricao }
export function enviarTreinoIntervals(treino) {
  return acao({ acao: "enviar", treino });
}

// ===== Treinos do plano no formato do Intervals.icu =====
// O Intervals.icu transforma este texto em passos (distância/tempo + pace)
// e manda para o Zepp, que coloca o treino no relógio.
// "mtr" = metros ("m" sozinho é minutos).

const LEVE = "5:30/km-6:30/km Pace";
const TROTE = "6:00/km-7:00/km Pace";
const STRIDE = "3:40/km-3:50/km Pace";

const pace = (min, max = min) =>
  min === max ? `${min}/km Pace` : `${min}/km-${max}/km Pace`;

function aquecimento(minutos = 10) {
  return `- Aquecimento ${minutos}m ${LEVE}`;
}

function desaquecimento(minutos = 5) {
  return `- Desaquecimento ${minutos}m ${LEVE}`;
}

function blocoRepeticao(titulo, vezes, passos) {
  return `${titulo} ${vezes}x\n${passos.join("\n")}`;
}

function strides(quantidade) {
  return blocoRepeticao("Strides", quantidade, [
    `- 100mtr ${STRIDE}`,
    `- Trote 100mtr ${TROTE}`
  ]);
}

function tiros({ vezes, metros, paceMin, paceMax, recuperacaoMetros }) {
  return [
    aquecimento(10),
    blocoRepeticao("Tiros", vezes, [
      `- ${metros}mtr ${pace(paceMin, paceMax)}`,
      `- Trote ${recuperacaoMetros}mtr ${TROTE}`
    ]),
    desaquecimento(5)
  ];
}

function continuo({ km, paceMin, paceMax, quantidadeStrides = 0 }) {
  const passos = [
    aquecimento(10),
    `- Contínuo ${km}km ${pace(paceMin, paceMax)}`
  ];
  if (quantidadeStrides) passos.push(strides(quantidadeStrides));
  passos.push(desaquecimento(5));
  return passos;
}

function longao(km = 12) {
  return [`- Longão ${km}km ${LEVE}`];
}

// Mesma ordem do plano: [terça, quinta, domingo] de cada semana
const ESTRUTURA_DO_PLANO = {
  1: [
    tiros({ vezes: 6, metros: 400, paceMin: "3:55", paceMax: "4:00", recuperacaoMetros: 200 }),
    continuo({ km: 5, paceMin: "4:25", paceMax: "4:30", quantidadeStrides: 4 }),
    longao()
  ],
  2: [
    tiros({ vezes: 5, metros: 800, paceMin: "3:57", paceMax: "4:03", recuperacaoMetros: 400 }),
    continuo({ km: 6, paceMin: "4:20", paceMax: "4:25", quantidadeStrides: 4 }),
    longao()
  ],
  3: [
    tiros({ vezes: 8, metros: 400, paceMin: "3:50", paceMax: "3:55", recuperacaoMetros: 200 }),
    continuo({ km: 6, paceMin: "4:15", paceMax: "4:20", quantidadeStrides: 4 }),
    longao()
  ],
  4: [
    tiros({ vezes: 4, metros: 1000, paceMin: "3:57", paceMax: "4:03", recuperacaoMetros: 400 }),
    continuo({ km: 7, paceMin: "4:13", paceMax: "4:17" }),
    longao()
  ],
  5: [
    tiros({ vezes: 10, metros: 400, paceMin: "3:48", paceMax: "3:52", recuperacaoMetros: 200 }),
    continuo({ km: 6, paceMin: "4:10", paceMax: "4:15", quantidadeStrides: 4 }),
    longao()
  ],
  6: [
    tiros({ vezes: 3, metros: 1200, paceMin: "3:57", paceMax: "4:03", recuperacaoMetros: 400 }),
    continuo({ km: 5, paceMin: "4:08", paceMax: "4:12", quantidadeStrides: 4 }),
    longao()
  ],
  7: [
    tiros({ vezes: 6, metros: 800, paceMin: "3:55", paceMax: "4:00", recuperacaoMetros: 400 }),
    continuo({ km: 5, paceMin: "4:03", paceMax: "4:07", quantidadeStrides: 4 }),
    longao()
  ],
  8: [
    [
      aquecimento(15),
      blocoRepeticao("Método norueguês", 4, [
        `- Forte 4m ${pace("3:55", "4:05")}`,
        `- Trote 3m ${TROTE}`
      ]),
      desaquecimento(10)
    ],
    continuo({ km: 4, paceMin: "5:10", paceMax: "5:30", quantidadeStrides: 3 }),
    longao()
  ]
};

// Texto do treino para o Intervals.icu (blocos separados por linha em branco)
export function montarTreinoIntervals(semana, indice) {
  const passos = ESTRUTURA_DO_PLANO[semana]?.[indice];
  return passos ? passos.join("\n\n") : null;
}
