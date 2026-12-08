import { obterUidDoUsuario } from "../_lib/autenticacao.js";
import { referenciaTokens } from "../_lib/stravaTokens.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const uid = await obterUidDoUsuario(req);
  if (!uid) {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  try {
    const snap = await referenciaTokens(uid).get();

    if (!snap.exists) {
      return res.status(200).json({ conectado: false });
    }

    // Só informações públicas: os tokens nunca saem do servidor
    const dados = snap.data();
    return res.status(200).json({
      conectado: true,
      atletaNome: dados.atletaNome || null,
      conectadoEm: dados.conectadoEm || null,
    });
  } catch (err) {
    console.error("Erro em /api/strava/status:", err);
    return res.status(500).json({ error: "Erro ao verificar a conexão com o Strava." });
  }
}
