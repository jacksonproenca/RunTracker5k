import { dbAdmin } from "../_lib/firebaseAdmin.js";

const STATE_VALIDADE_MS = 10 * 60 * 1000; // 10 minutos

export default async function handler(req, res) {
  const appUrl = new URL(process.env.STRAVA_REDIRECT_URI).origin;
  const voltar = (status) => res.redirect(`${appUrl}/?strava=${status}`);

  try {
    const { code, state, error, scope } = req.query;

    if (error) return voltar("negado");
    if (!code || !state) return voltar("erro");

    // Descobre qual usuário iniciou a conexão
    const stateRef = dbAdmin.collection("stravaOAuthStates").doc(String(state));
    const stateSnap = await stateRef.get();
    if (!stateSnap.exists) return voltar("erro");

    const { uid, createdAt } = stateSnap.data();
    await stateRef.delete(); // uso único

    if (Date.now() - createdAt > STATE_VALIDADE_MS) return voltar("expirado");

    if (!String(scope || "").includes("activity:read")) {
      return voltar("permissao");
    }

    // Troca o code pelos tokens do Strava
    const resposta = await fetch("https://www.strava.com/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.STRAVA_CLIENT_ID,
        client_secret: process.env.STRAVA_CLIENT_SECRET,
        code,
        grant_type: "authorization_code",
      }),
    });

    if (!resposta.ok) {
      console.error("Erro do Strava:", await resposta.text());
      return voltar("erro");
    }

    const dados = await resposta.json();

    // Tokens ficam numa coleção acessível só pelo servidor
    await dbAdmin.collection("stravaTokens").doc(uid).set({
      accessToken: dados.access_token,
      refreshToken: dados.refresh_token,
      expiresAt: dados.expires_at,
      athleteId: dados.athlete?.id ?? null,
      atletaNome: [dados.athlete?.firstname, dados.athlete?.lastname].filter(Boolean).join(" ") || null,
      scope: String(scope),
      conectadoEm: Date.now(),
      updatedAt: Date.now(),
    });

    return voltar("conectado");
  } catch (err) {
    console.error("Erro no callback do Strava:", err);
    return voltar("erro");
  }
}