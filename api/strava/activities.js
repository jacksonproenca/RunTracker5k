import { authAdmin, dbAdmin } from "../_lib/firebaseAdmin.js";

const TIPOS_CORRIDA = ["Run", "TrailRun", "VirtualRun"];

async function renovarToken(ref, tokens) {
  const resposta = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: tokens.refreshToken,
    }),
  });

  if (!resposta.ok) {
    console.error("Erro ao renovar token:", await resposta.text());
    return null;
  }

  const dados = await resposta.json();
  const novos = {
    accessToken: dados.access_token,
    refreshToken: dados.refresh_token,
    expiresAt: dados.expires_at,
    updatedAt: Date.now(),
  };

  await ref.update(novos);
  return { ...tokens, ...novos };
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  // Identifica o usuário logado
  const authHeader = req.headers.authorization || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!idToken) {
    return res.status(401).json({ error: "Usuário não autenticado." });
  }

  let uid;
  try {
    ({ uid } = await authAdmin.verifyIdToken(idToken));
  } catch {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  try {
    const ref = dbAdmin.collection("stravaTokens").doc(uid);
    const snap = await ref.get();

    if (!snap.exists) {
      return res.status(200).json({ conectado: false, atividades: [] });
    }

    let tokens = snap.data();

    // Renova o token se expira em menos de 1 minuto
    if (tokens.expiresAt * 1000 < Date.now() + 60_000) {
      tokens = await renovarToken(ref, tokens);
      if (!tokens) {
        return res.status(401).json({
          error: "A conexão com o Strava expirou. Conecte novamente.",
          reconectar: true,
        });
      }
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