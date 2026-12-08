import { obterUidDoUsuario } from "../_lib/autenticacao.js";
import { referenciaTokens, obterTokensValidos } from "../_lib/stravaTokens.js";
import { dbAdmin } from "../_lib/firebaseAdmin.js";
import { referenciaUsuarioCorridas } from "../_lib/stravaCorridas.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const uid = await obterUidDoUsuario(req);
  if (!uid) {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  try {
    const ref = referenciaTokens(uid);
    const { conectado, tokens } = await obterTokensValidos(ref);

    if (!conectado) {
      return res.status(200).json({ conectado: false });
    }

    // Revoga o acesso do RunTracker na conta Strava
    if (tokens?.accessToken) {
      const resposta = await fetch("https://www.strava.com/oauth/deauthorize", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ access_token: tokens.accessToken }),
      });

      if (!resposta.ok) {
        console.error("Strava não confirmou a revogação:", resposta.status, await resposta.text());
      }
    }

    // Apaga os tokens e as corridas importadas, mesmo se o Strava não responder
    await ref.delete();
    await dbAdmin.recursiveDelete(referenciaUsuarioCorridas(uid));

    return res.status(200).json({ conectado: false });
  } catch (err) {
    console.error("Erro em /api/strava/disconnect:", err);
    return res.status(500).json({ error: "Erro ao desconectar o Strava." });
  }
}
