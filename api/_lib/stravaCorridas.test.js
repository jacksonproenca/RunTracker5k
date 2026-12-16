import { afterEach, describe, expect, it, vi } from "vitest";

// Sem conta de serviço nos testes: o Firebase Admin é substituído.
vi.mock("./firebaseAdmin.js", () => ({ dbAdmin: {} }));

import {
  detalhesDaAtividade,
  precisaDetalhes,
  resumoDaAtividade,
  stravaGet,
  VERSAO_DETALHES
} from "./stravaCorridas.js";

afterEach(() => vi.unstubAllGlobals());

describe("resumoDaAtividade", () => {
  it("converte metros em km e calcula o pace", () => {
    const resumo = resumoDaAtividade({
      id: 1, name: "Corrida", sport_type: "Run", distance: 5000, moving_time: 1500,
      elapsed_time: 1520, start_date: "2026-12-10T10:00:00Z", start_date_local: "2026-12-10T07:00:00Z"
    });
    expect(resumo).toMatchObject({ distanciaKm: 5, paceSegundos: 300, fcMedia: null });
  });

  it("não divide por zero quando não há distância", () => {
    expect(resumoDaAtividade({ distance: 0, moving_time: 600 }).paceSegundos).toBeNull();
  });
});

describe("detalhesDaAtividade", () => {
  it("lê os recordes com K maiúsculo ou minúsculo", () => {
    const detalhes = detalhesDaAtividade({
      best_efforts: [{ name: "1K", elapsed_time: 250 }, { name: "5k", elapsed_time: 1400 }]
    });
    expect(detalhes).toMatchObject({ melhor1kSegundos: 250, melhor5kSegundos: 1400 });
  });

  it("monta as parciais e dobra a cadência", () => {
    const detalhes = detalhesDaAtividade({
      average_cadence: 86,
      splits_metric: [{ split: 1, distance: 1000, moving_time: 290 }]
    });
    expect(detalhes.cadencia).toBe(172);
    expect(detalhes.parciais[0]).toMatchObject({ km: 1, paceSegundos: 290 });
  });
});

describe("precisaDetalhes", () => {
  it("busca de novo quando a versão salva é antiga", () => {
    expect(precisaDetalhes({})).toBe(true);
    expect(precisaDetalhes({ detalhesVersao: VERSAO_DETALHES })).toBe(false);
  });
});

describe("stravaGet", () => {
  it("envia o token e devolve os dados", async () => {
    const fetchFalso = vi.fn().mockResolvedValue({ ok: true, json: async () => [{ id: 1 }] });
    vi.stubGlobal("fetch", fetchFalso);

    await expect(stravaGet("/athlete/activities", "token")).resolves.toEqual([{ id: 1 }]);
    expect(fetchFalso.mock.calls[0][1].headers.Authorization).toBe("Bearer token");
  });

  it.each([401, 404, 429])("traduz o erro %i", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status }));
    await expect(stravaGet("/x", "token")).rejects.toMatchObject({ status });
  });
});
