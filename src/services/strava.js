import { auth } from "./firebase";

// Chama uma rota /api/strava/... enviando o login do usuário
async function chamarApiStrava(caminho, opcoes = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Faça login primeiro.");

  const token = await user.getIdToken();
  const resposta = await fetch(`/api/strava/${caminho}`, {
    ...opcoes,
    headers: { ...(opcoes.headers || {}), Authorization: `Bearer ${token}` },
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.error || "Erro ao comunicar com o Strava.");
  }

  return dados;
}

// Guarda a última busca por 1 minuto, para as telas do painel
// não consultarem o servidor várias vezes ao abrir o app
const CACHE_MS = 60 * 1000;
let cache = { momento: 0, promessa: null };
const cacheDetalhes = new Map();

export function limparCacheStrava() {
  cache = { momento: 0, promessa: null };
  cacheDetalhes.clear();
}

export function buscarAtividadesStrava() {
  if (cache.promessa && Date.now() - cache.momento < CACHE_MS) return cache.promessa;

  const promessa = chamarApiStrava("activities");
  cache = { momento: Date.now(), promessa };

  // Se der erro, não guarda o erro no cache
  promessa.catch(() => {
    if (cache.promessa === promessa) cache = { momento: 0, promessa: null };
  });

  return promessa; // { conectado, atividades: [...], pendentes, aviso }
}

// Detalhes de uma corrida (parciais por km, melhor 5 km...)
export function buscarDetalhesCorrida(id) {
  if (cacheDetalhes.has(id)) return cacheDetalhes.get(id);

  const promessa = chamarApiStrava(`activity?id=${encodeURIComponent(id)}`)
    .then((dados) => dados.corrida);

  cacheDetalhes.set(id, promessa);
  promessa.catch(() => cacheDetalhes.delete(id));

  return promessa;
}

export function obterStatusStrava() {
  return chamarApiStrava("status"); // { conectado, atletaNome, conectadoEm }
}

export async function iniciarConexaoStrava() {
  const dados = await chamarApiStrava("connect", { method: "POST" });
  window.location.href = dados.url; // vai para a página de autorização do Strava
}

export async function desconectarStrava() {
  await chamarApiStrava("disconnect", { method: "POST" });
  limparCacheStrava();
}

// Resultados de 5 km, do mais antigo para o mais recente.
// Usa o melhor trecho de 5 km que o Strava calcula (best effort), inclusive
// dentro de corridas mais longas. Para uma corrida de ~5 km sem esse dado
// (detalhes ainda não importados), usa o tempo ajustado para 5,00 km.
export function calcularResultados5k(corridas) {
  return corridas
    .map((corrida) => {
      if (corrida.melhor5kSegundos > 0) {
        return { ...corrida, tempo5k: corrida.melhor5kSegundos, estimado: false };
      }

      const km = corrida.distanciaKm;
      if (km >= 4.95 && km <= 5.2 && corrida.tempoSegundos > 0) {
        return {
          ...corrida,
          tempo5k: Math.round(corrida.tempoSegundos * 5 / km),
          estimado: true
        };
      }

      return null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.data?.getTime() || 0) - (b.data?.getTime() || 0));
}

export function melhorTempo5k(corridas) {
  const resultados = calcularResultados5k(corridas);
  return resultados.length ? Math.min(...resultados.map((r) => r.tempo5k)) : null;
}

// "19:59" -> 1199 | "1:02:05" -> 3725 | inválido -> null
export function tempoParaSegundos(texto) {
  const partes = String(texto || "").trim().split(":");
  if (partes.length < 2 || partes.length > 3) return null;
  if (!partes.every((p) => /^\d+$/.test(p))) return null;

  const numeros = partes.map(Number);
  if (numeros.slice(1).some((n) => n > 59)) return null;

  const total = numeros.reduce((acc, n) => acc * 60 + n, 0);
  return total > 0 ? total : null;
}

// 1530 -> "25:30" | 3725 -> "1:02:05"
export function formatarTempo(segundos) {
  if (segundos == null || !Number.isFinite(segundos)) return "--";
  segundos = Math.round(segundos);
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  const s = segundos % 60;
  const mm = String(m).padStart(h ? 2 : 1, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

// 300 -> "5:00/km"
export function formatarPace(segundosPorKm) {
  if (!segundosPorKm) return "--";
  return `${formatarTempo(segundosPorKm)}/km`;
}
