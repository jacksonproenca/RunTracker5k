import { obterUidDoUsuario } from "./_lib/autenticacao.js";
import { dbAdmin } from "./_lib/firebaseAdmin.js";

// Ligação com o Intervals.icu, que repassa os treinos ao Zepp/relógio Amazfit.
// A chave de API fica só no servidor (coleção intervalsContas, fechada ao navegador).
const API = "https://intervals.icu/api/v1";

function referenciaConta(uid) {
  return dbAdmin.collection("intervalsContas").doc(uid);
}

function cabecalhoAutorizacao(apiKey) {
  const credencial = Buffer.from(`API_KEY:${apiKey}`).toString("base64");
  return { Authorization: `Basic ${credencial}` };
}

// "0" = o atleta dono da chave de API
async function chamarIntervals(caminho, apiKey, opcoes = {}) {
  return fetch(`${API}/athlete/0${caminho}`, {
    ...opcoes,
    headers: {
      ...cabecalhoAutorizacao(apiKey),
      ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
    },
  });
}

async function conectar(uid, corpo, res) {
  const apiKey = String(corpo.apiKey || "").trim();

  if (!/^[A-Za-z0-9]{10,100}$/.test(apiKey)) {
    return res.status(400).json({ error: "Chave de API inválida. Copie de novo do Intervals.icu." });
  }

  const resposta = await chamarIntervals("", apiKey);

  if (resposta.status === 401 || resposta.status === 403) {
    return res.status(400).json({ error: "O Intervals.icu não aceitou essa chave de API." });
  }
  if (!resposta.ok) {
    console.error("Erro do Intervals.icu:", resposta.status, await resposta.text());
    return res.status(502).json({ error: "Não foi possível falar com o Intervals.icu agora." });
  }

  const atleta = await resposta.json();
  const atletaNome = atleta.name || [atleta.firstname, atleta.lastname].filter(Boolean).join(" ") || null;

  await referenciaConta(uid).set({
    apiKey,
    atletaId: atleta.id || null,
    atletaNome,
    conectadoEm: Date.now(),
  });

  return res.status(200).json({ conectado: true, atletaNome });
}

async function enviarTreino(uid, corpo, res) {
  const snap = await referenciaConta(uid).get();
  if (!snap.exists) {
    return res.status(400).json({ error: "Conecte o Intervals.icu em Meu perfil primeiro." });
  }

  const treino = corpo.treino || {};
  const data = String(treino.data || "");
  const nome = String(treino.nome || "").trim();
  const descricao = String(treino.descricao || "").trim();
  const id = String(treino.id || "");

  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return res.status(400).json({ error: "Data do treino inválida." });
  }
  if (!nome || nome.length > 120 || !descricao || descricao.length > 4000) {
    return res.status(400).json({ error: "Treino inválido." });
  }
  if (!/^[a-z0-9-]{1,60}$/.test(id)) {
    return res.status(400).json({ error: "Identificação do treino inválida." });
  }

  const { apiKey } = snap.data();

  // external_id: reenviar o mesmo treino atualiza o existente em vez de duplicar
  const resposta = await chamarIntervals("/events/bulk?upsert=true", apiKey, {
    method: "POST",
    body: JSON.stringify([
      {
        category: "WORKOUT",
        type: "Run",
        start_date_local: `${data}T00:00:00`,
        name: nome,
        description: descricao,
        external_id: `runtracker5k-${id}`,
      },
    ]),
  });

  if (resposta.status === 401 || resposta.status === 403) {
    return res.status(401).json({
      error: "O Intervals.icu recusou a chave de API. Conecte de novo em Meu perfil.",
    });
  }
  if (!resposta.ok) {
    console.error("Erro ao enviar treino:", resposta.status, await resposta.text());
    return res.status(502).json({ error: "Não foi possível enviar o treino ao Intervals.icu." });
  }

  return res.status(200).json({ enviado: true });
}

export default async function handler(req, res) {
  const uid = await obterUidDoUsuario(req);
  if (!uid) {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  try {
    if (req.method === "GET") {
      const snap = await referenciaConta(uid).get();
      // Nunca devolve a chave de API ao navegador
      return res.status(200).json(
        snap.exists
          ? { conectado: true, atletaNome: snap.data().atletaNome || null }
          : { conectado: false }
      );
    }

    if (req.method !== "POST") {
      return res.status(405).json({ error: "Método não permitido." });
    }

    const corpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

    if (corpo.acao === "conectar") return await conectar(uid, corpo, res);
    if (corpo.acao === "enviar") return await enviarTreino(uid, corpo, res);
    if (corpo.acao === "desconectar") {
      await referenciaConta(uid).delete();
      return res.status(200).json({ conectado: false });
    }

    return res.status(400).json({ error: "Ação inválida." });
  } catch (err) {
    console.error("Erro em /api/intervals:", err);
    return res.status(500).json({ error: "Erro interno na ligação com o Intervals.icu." });
  }
}
