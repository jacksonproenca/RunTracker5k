import { obterUidDoUsuario } from "../_lib/autenticacao.js";
import { referenciaTokens, obterTokensValidos } from "../_lib/stravaTokens.js";
import { dbAdmin } from "../_lib/firebaseAdmin.js";
import {
  TIPOS_CORRIDA,
  ErroStrava,
  referenciaCorridas,
  stravaGet,
  resumoDaAtividade,
  detalhesDaAtividade,
  precisaDetalhes,
} from "../_lib/stravaCorridas.js";
import { garantirAssinatura } from "../_lib/stravaWebhook.js";

// As corridas novas chegam pelo webhook (api/strava/webhook.js); esta busca
// periódica é só uma rede de segurança, caso algum aviso da Strava se perca.
const INTERVALO_SINCRONIZACAO_MS = 6 * 60 * 60 * 1000; // a cada 6 horas
const INTERVALO_COM_PENDENTES_MS = 2 * 60 * 1000;    // ...ou a cada 2 min enquanto importa detalhes
const MARGEM_REIMPORTACAO_S = 7 * 24 * 60 * 60;       // relê a última semana (corridas enviadas com atraso)
const POR_PAGINA = 200;
const MAX_PAGINAS = 15;                               // até 3.000 atividades na primeira importação
const DETALHES_POR_SINCRONIZACAO = 15;
const DISTANCIA_MINIMA_5K = 4.9;

// Busca atividades novas no Strava e grava as corridas no Firestore
async function importarNovas(ref, corridasRef, tokens) {
  const depois = Math.max(0, (tokens.sincronizadoAte || 0) - MARGEM_REIMPORTACAO_S);
  let maisRecente = tokens.sincronizadoAte || 0;

  for (let pagina = 1; pagina <= MAX_PAGINAS; pagina++) {
    const lista = await stravaGet(
      `/athlete/activities?after=${depois}&per_page=${POR_PAGINA}&page=${pagina}`,
      tokens.accessToken
    );

    const corridas = lista.filter((a) => TIPOS_CORRIDA.includes(a.sport_type || a.type));

    if (corridas.length) {
      const lote = dbAdmin.batch();
      for (const a of corridas) {
        // merge: não apaga os detalhes já importados
        lote.set(corridasRef.doc(String(a.id)), resumoDaAtividade(a), { merge: true });
      }
      await lote.commit();
    }

    for (const a of lista) {
      const inicio = Math.floor((Date.parse(a.start_date) || 0) / 1000);
      if (inicio > maisRecente) maisRecente = inicio;
    }

    if (lista.length < POR_PAGINA) break;
  }

  await ref.update({ sincronizadoAte: maisRecente });
}

// Busca os detalhes (melhor 5 km, parciais) das corridas de 5 km ou mais que ainda não têm
async function importarDetalhes(corridasRef, corridas, accessToken) {
  const pendentes = corridas
    .filter((c) => precisaDetalhes(c) && c.distanciaKm >= DISTANCIA_MINIMA_5K)
    .sort((a, b) => b.inicioUtc - a.inicioUtc)
    .slice(0, DETALHES_POR_SINCRONIZACAO);

  // 5 de cada vez, para não demorar nem estourar o limite do Strava
  for (let i = 0; i < pendentes.length; i += 5) {
    const grupo = pendentes.slice(i, i + 5);

    await Promise.all(
      grupo.map(async (corrida) => {
        const detalhe = await stravaGet(`/activities/${corrida.id}`, accessToken);
        const dados = detalhesDaAtividade(detalhe);
        await corridasRef.doc(String(corrida.id)).set(dados, { merge: true });
        Object.assign(corrida, dados);
      })
    );
  }
}

async function lerCorridas(corridasRef) {
  const snap = await corridasRef.get();
  return snap.docs.map((d) => d.data());
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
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
      return res.status(200).json({ conectado: false, atividades: [] });
    }

    if (!tokens) {
      return res.status(401).json({
        error: "A conexão com o Strava expirou. Conecte novamente.",
        reconectar: true,
      });
    }

    const corridasRef = referenciaCorridas(uid);
    let corridas = await lerCorridas(corridasRef);
    let aviso = "";

    const temPendentes = corridas.some(
      (c) => precisaDetalhes(c) && c.distanciaKm >= DISTANCIA_MINIMA_5K
    );
    const intervalo = temPendentes ? INTERVALO_COM_PENDENTES_MS : INTERVALO_SINCRONIZACAO_MS;
    const precisaSincronizar =
      !tokens.ultimaSincronizacao || Date.now() - tokens.ultimaSincronizacao > intervalo;

    if (precisaSincronizar) {
      // Na primeira vez, registra o webhook da Strava (corridas novas na hora)
      await garantirAssinatura();

      try {
        await importarNovas(ref, corridasRef, tokens);
        corridas = await lerCorridas(corridasRef);
        await importarDetalhes(corridasRef, corridas, tokens.accessToken);
      } catch (err) {
        if (err instanceof ErroStrava && err.status === 401) {
          return res.status(401).json({ error: err.message, reconectar: true });
        }
        // Outros erros: mostra o que já foi importado e avisa
        console.error("Erro ao sincronizar com o Strava:", err);
        aviso = err instanceof ErroStrava
          ? err.message
          : "Não foi possível buscar novidades no Strava agora.";
      }

      await ref.update({ ultimaSincronizacao: Date.now() });
    }

    // As parciais ficam de fora da lista (vêm em /api/strava/activity)
    const atividades = corridas
      .map((corrida) => {
        const resumo = { ...corrida };
        delete resumo.parciais;
        return resumo;
      })
      .sort((a, b) => b.inicioUtc - a.inicioUtc);

    const pendentes = atividades.filter(
      (c) => precisaDetalhes(c) && c.distanciaKm >= DISTANCIA_MINIMA_5K
    ).length;

    return res.status(200).json({ conectado: true, atividades, pendentes, aviso });
  } catch (err) {
    console.error("Erro em /api/strava/activities:", err);
    return res.status(500).json({ error: "Erro interno ao buscar atividades." });
  }
}
