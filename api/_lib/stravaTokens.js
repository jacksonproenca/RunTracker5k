import { dbAdmin } from "./firebaseAdmin.js";

export function referenciaTokens(uid) {
  return dbAdmin.collection("stravaTokens").doc(uid);
}

async function renovarToken(refreshToken) {
  const resposta = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!resposta.ok) {
    console.error("Erro ao renovar token:", await resposta.text());
    return null;
  }

  const dados = await resposta.json();

  return {
    accessToken: dados.access_token,
    refreshToken: dados.refresh_token,
    expiresAt: dados.expires_at,
    updatedAt: Date.now(),
  };
}

// Devolve { conectado, tokens }. Renova o token se ele expira em menos de 1 minuto.
// tokens = null quando o usuário está conectado mas a renovação falhou.
export async function obterTokensValidos(ref) {
  const snap = await ref.get();

  if (!snap.exists) {
    return { conectado: false, tokens: null };
  }

  let tokens = snap.data();

  if (tokens.expiresAt * 1000 < Date.now() + 60_000) {
    const renovados = await renovarToken(tokens.refreshToken);
    if (!renovados) return { conectado: true, tokens: null };

    await ref.update(renovados);
    tokens = { ...tokens, ...renovados };
  }

  return { conectado: true, tokens };
}
