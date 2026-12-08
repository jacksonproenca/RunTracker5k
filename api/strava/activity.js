import { obterUidDoUsuario } from "../_lib/autenticacao.js";
import { referenciaTokens, obterTokensValidos } from "../_lib/stravaTokens.js";
import {
  ErroStrava,
  referenciaCorridas,
  stravaGet,
  detalhesDaAtividade,
  precisaDetalhes,
} from "../_lib/stravaCorridas.js";

// Detalhes de uma corrida: busca no Strava na primeira vez e guarda
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const uid = await obterUidDoUsuario(req);
  if (!uid) {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  const id = String(req.query.id || "");
  if (!/^\d+$/.test(id)) {
    return res.status(400).json({ error: "Atividade inválida." });
  }

  try {
    // Só aceita corridas que já foram importadas para este usuário
    const corridaRef = referenciaCorridas(uid).doc(id);
    const snap = await corridaRef.get();

    if (!snap.exists) {
      return res.status(404).json({ error: "Corrida não encontrada." });
    }

    const corrida = snap.data();
    if (!precisaDetalhes(corrida) && Array.isArray(corrida.parciais)) {
      return res.status(200).json({ corrida });
    }

    const { tokens } = await obterTokensValidos(referenciaTokens(uid));
    if (!tokens) {
      return res.status(401).json({
        error: "A conexão com o Strava expirou. Conecte novamente.",
        reconectar: true,
      });
    }

    const detalhes = detalhesDaAtividade(await stravaGet(`/activities/${id}`, tokens.accessToken));
    await corridaRef.set(detalhes, { merge: true });

    return res.status(200).json({ corrida: { ...corrida, ...detalhes } });
  } catch (err) {
    if (err instanceof ErroStrava) {
      return res.status(err.status === 401 ? 401 : err.status).json({
        error: err.message,
        reconectar: err.status === 401,
      });
    }
    console.error("Erro em /api/strava/activity:", err);
    return res.status(500).json({ error: "Erro ao buscar os detalhes da corrida." });
  }
}
