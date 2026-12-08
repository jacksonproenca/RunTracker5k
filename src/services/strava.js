import { auth } from "./firebase";

export async function buscarAtividadesStrava(pagina = 1) {
  const user = auth.currentUser;
  if (!user) throw new Error("Faça login primeiro.");

  const token = await user.getIdToken();
  const resposta = await fetch(`/api/strava/activities?pagina=${pagina}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.error || "Erro ao buscar atividades do Strava.");
  }

  return dados; // { conectado, pagina, atividades: [...] }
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