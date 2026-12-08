import { dbAdmin } from "./firebaseAdmin.js";

export const TIPOS_CORRIDA = ["Run", "TrailRun", "VirtualRun"];

// Corridas importadas ficam em stravaCorridas/{uid}/corridas/{id}.
// Só o servidor acessa essa coleção.
export function referenciaCorridas(uid) {
  return dbAdmin.collection("stravaCorridas").doc(uid).collection("corridas");
}

export function referenciaUsuarioCorridas(uid) {
  return dbAdmin.collection("stravaCorridas").doc(uid);
}

export class ErroStrava extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

// GET na API do Strava, com erros traduzidos
export async function stravaGet(caminho, accessToken) {
  const resposta = await fetch(`https://www.strava.com/api/v3${caminho}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (resposta.ok) return resposta.json();

  if (resposta.status === 401) {
    throw new ErroStrava(401, "O Strava recusou o acesso. Conecte novamente.");
  }
  if (resposta.status === 429) {
    throw new ErroStrava(429, "Limite de consultas do Strava atingido. Tente novamente em alguns minutos.");
  }
  if (resposta.status === 404) {
    throw new ErroStrava(404, "Atividade não encontrada no Strava.");
  }

  console.error("Erro do Strava:", resposta.status, await resposta.text());
  throw new ErroStrava(502, "Erro ao consultar o Strava.");
}

// Resumo de uma atividade (vem da lista de atividades)
export function resumoDaAtividade(a) {
  const distanciaKm = a.distance / 1000;

  return {
    id: a.id,
    nome: a.name,
    tipo: a.sport_type || a.type,
    // Horário local da corrida (o Strava manda com "Z", mas é a hora local)
    dataLocal: a.start_date_local,
    inicioUtc: Date.parse(a.start_date) || 0,
    distanciaKm: Number(distanciaKm.toFixed(2)),
    tempoSegundos: a.moving_time,
    tempoTotalSegundos: a.elapsed_time,
    paceSegundos: distanciaKm > 0 ? Math.round(a.moving_time / distanciaKm) : null,
    elevacaoM: a.total_elevation_gain ?? null,
    fcMedia: a.average_heartrate ?? null,
    fcMax: a.max_heartrate ?? null,
  };
}

// Versão do formato dos detalhes. Subir este número faz o servidor buscar
// os detalhes de novo (ex.: a v1 não lia os recordes por causa de "5K" x "5k").
export const VERSAO_DETALHES = 2;

export function precisaDetalhes(corrida) {
  return (corrida.detalhesVersao || 0) < VERSAO_DETALHES;
}

// A Strava chama os recordes de "1K", "5K", "10K"... (com K maiúsculo)
function melhorEsforco(detalhe, nome) {
  const esforco = (detalhe.best_efforts || []).find(
    (e) => String(e.name || "").toLowerCase() === nome.toLowerCase()
  );
  return esforco ? esforco.elapsed_time : null;
}

// Detalhes de uma atividade (vem de /activities/{id})
export function detalhesDaAtividade(d) {
  const parciais = (d.splits_metric || []).map((s) => {
    const km = s.distance / 1000;
    return {
      km: s.split,
      distanciaKm: Number(km.toFixed(2)),
      tempoSegundos: s.moving_time,
      paceSegundos: km > 0 ? Math.round(s.moving_time / km) : null,
      fcMedia: s.average_heartrate ?? null,
      elevacaoM: s.elevation_difference ?? null,
    };
  });

  return {
    detalhado: true,
    detalhesVersao: VERSAO_DETALHES,
    melhor1kSegundos: melhorEsforco(d, "1k"),
    melhor5kSegundos: melhorEsforco(d, "5k"),
    cadencia: d.average_cadence ? Math.round(d.average_cadence * 2) : null,
    calorias: d.calories ?? null,
    parciais,
  };
}
