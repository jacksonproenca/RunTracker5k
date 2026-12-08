import { obterUidDoUsuario } from "../_lib/autenticacao.js";
import { referenciaTokens, obterTokensValidos } from "../_lib/stravaTokens.js";

const TIPOS_CORRIDA = ["Run", "TrailRun", "VirtualRun"];

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const uid = await obterUidDoUsuario(req);
  if (!uid) {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  try {
    const { conectado, tokens } = await obterTokensValidos(referenciaTokens(uid));

    if (!conectado) {
      return res.status(200).json({ conectado: false, atividades: [] });
    }

    if (!tokens) {
      return res.status(401).json({
        error: "A conexão com o Strava expirou. Conecte novamente.",
        reconectar: true,
      });
    }

    const pagina = Math.max(1, parseInt(req.query.pagina, 10) || 1);
    const resposta = await fetch(
      `https://www.strava.com/api/v3/athlete/activities?per_page=50&page=${pagina}`,
      { headers: { Authorization: `Bearer ${tokens.accessToken}` } }
    );

    if (resposta.status === 401) {
      return res.status(401).json({
        error: "O Strava recusou o acesso. Conecte novamente.",
        reconectar: true,
      });
    }

    if (resposta.status === 429) {
      return res.status(429).json({
        error: "Limite de consultas do Strava atingido. Tente novamente em alguns minutos.",
      });
    }

    if (!resposta.ok) {
      console.error("Erro do Strava:", await resposta.text());
      return res.status(502).json({ error: "Erro ao buscar atividades no Strava." });
    }

    const lista = await resposta.json();

    const atividades = lista
      .filter((a) => TIPOS_CORRIDA.includes(a.sport_type || a.type))
      .map((a) => {
        const distanciaKm = a.distance / 1000;
        return {
          id: a.id,
          nome: a.name,
          data: a.start_date_local,
          tipo: a.sport_type || a.type,
          distanciaKm: Number(distanciaKm.toFixed(2)),
          tempoSegundos: a.moving_time,
          paceSegundosPorKm: distanciaKm > 0 ? Math.round(a.moving_time / distanciaKm) : null,
          elevacaoM: a.total_elevation_gain,
          fcMedia: a.average_heartrate ?? null,
        };
      });

    return res.status(200).json({ conectado: true, pagina, atividades });
  } catch (err) {
    console.error("Erro em /api/strava/activities:", err);
    return res.status(500).json({ error: "Erro interno ao buscar atividades." });
  }
}
