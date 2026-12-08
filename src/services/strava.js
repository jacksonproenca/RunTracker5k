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

// Guarda a última busca por 1 minuto, para o Histórico e a Evolução
// não consultarem o Strava duas vezes ao abrir o app
const CACHE_MS = 60 * 1000;
let cache = { pagina: null, momento: 0, promessa: null };

export function limparCacheStrava() {
  cache = { pagina: null, momento: 0, promessa: null };
}

export function buscarAtividadesStrava(pagina = 1) {
  const valido = cache.pagina === pagina && Date.now() - cache.momento < CACHE_MS;
  if (valido && cache.promessa) return cache.promessa;

  const promessa = chamarApiStrava(`activities?pagina=${pagina}`);
  cache = { pagina, momento: Date.now(), promessa };

  // Se der erro, não guarda o erro no cache
  promessa.catch(() => {
    if (cache.promessa === promessa) limparCacheStrava();
  });

  return promessa; // { conectado, pagina, atividades: [...] }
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

// 1530 -> "25:30" | 3725 -> "1:02:05"
export function formatarTempo(segundos) {
  if (segundos == null) return "--";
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
