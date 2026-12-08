import { waitUntil } from "@vercel/functions";
import { obterUidDoUsuario } from "../_lib/autenticacao.js";
import {
  configWebhookRef,
  tokenDeVerificacao,
  registrarAssinatura,
} from "../_lib/stravaWebhook.js";
import { dbAdmin } from "../_lib/firebaseAdmin.js";
import { referenciaTokens, obterTokensValidos } from "../_lib/stravaTokens.js";
import {
  TIPOS_CORRIDA,
  ErroStrava,
  referenciaCorridas,
  referenciaUsuarioCorridas,
  stravaGet,
  resumoDaAtividade,
  detalhesDaAtividade,
} from "../_lib/stravaCorridas.js";

// Webhook da Strava: a Strava avisa aqui quando um atleta cria, altera ou
// apaga uma atividade, ou quando revoga o acesso do RunTracker pelo site.
// https://developers.strava.com/docs/webhooks/

// ---------- Processamento dos eventos ----------

async function encontrarUsuario(athleteId) {
  const snap = await dbAdmin
    .collection("stravaTokens")
    .where("athleteId", "==", Number(athleteId))
    .limit(1)
    .get();

  return snap.empty ? null : snap.docs[0].id;
}

async function apagarDadosDoUsuario(uid) {
  await referenciaTokens(uid).delete();
  await dbAdmin.recursiveDelete(referenciaUsuarioCorridas(uid));
}

async function processarEvento(evento) {
  const uid = await encontrarUsuario(evento.owner_id);
  if (!uid) return; // atleta não usa o RunTracker

  const ref = referenciaTokens(uid);
  const { tokens } = await obterTokensValidos(ref);

  // Atleta revogou o acesso pelo site da Strava
  if (evento.object_type === "athlete") {
    if (evento.updates?.authorized !== "false") return;

    // Os eventos não são assinados: confirma com a Strava antes de apagar
    if (tokens) {
      try {
        await stravaGet("/athlete", tokens.accessToken);
        return; // o token ainda funciona: não foi revogado
      } catch (err) {
        if (!(err instanceof ErroStrava && err.status === 401)) throw err;
      }
    }

    await apagarDadosDoUsuario(uid);
    return;
  }

  if (evento.object_type !== "activity" || !tokens) return;

  const corridaRef = referenciaCorridas(uid).doc(String(evento.object_id));

  let atividade;
  try {
    atividade = await stravaGet(`/activities/${evento.object_id}`, tokens.accessToken);
  } catch (err) {
    // Apagada (ou privada para o app): remove do RunTracker
    if (err instanceof ErroStrava && err.status === 404) {
      await corridaRef.delete();
      return;
    }
    throw err;
  }

  if (TIPOS_CORRIDA.includes(atividade.sport_type || atividade.type)) {
    await corridaRef.set(
      { ...resumoDaAtividade(atividade), ...detalhesDaAtividade(atividade) },
      { merge: true }
    );
  } else {
    // Mudou para outro esporte (pedal, caminhada...): sai da lista de corridas
    await corridaRef.delete();
  }
}

// ---------- Handler ----------

export default async function handler(req, res) {
  // 1) Verificação da assinatura: a Strava chama com hub.challenge
  if (req.method === "GET") {
    const modo = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const desafio = req.query["hub.challenge"];

    if (modo === "subscribe" && token === tokenDeVerificacao() && desafio) {
      return res.status(200).json({ "hub.challenge": desafio });
    }
    return res.status(403).json({ error: "Verificação inválida." });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const corpo = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // 2) Pedido do app para registrar a assinatura de novo (normalmente é automático)
  if (corpo.acao === "registrar") {
    const uid = await obterUidDoUsuario(req);
    if (!uid) {
      return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
    }

    try {
      const assinaturaId = await registrarAssinatura();
      return res.status(200).json({ registrado: true, assinaturaId });
    } catch (err) {
      console.error("Erro ao registrar webhook:", err);
      return res.status(502).json({ error: "A Strava não aceitou o registro do webhook." });
    }
  }

  // 3) Evento da Strava: responde na hora (a Strava espera até 2 s)
  //    e processa em segundo plano
  try {
    const config = await configWebhookRef().get();
    const assinaturaId = config.exists ? config.data().assinaturaId : null;

    if (!assinaturaId || Number(corpo.subscription_id) !== Number(assinaturaId)) {
      return res.status(200).json({ ignorado: true });
    }
  } catch (err) {
    console.error("Erro ao ler config do webhook:", err);
    return res.status(500).json({ error: "Erro interno." });
  }

  waitUntil(
    processarEvento(corpo).catch((err) =>
      console.error("Erro ao processar evento da Strava:", err)
    )
  );

  return res.status(200).json({ recebido: true });
}
