import { describe, expect, it, vi } from "vitest";

// As funções testadas são puras; o Firebase não entra nos testes.
vi.mock("./firebase", () => ({ auth: {} }));

import {
  calcularResultados5k,
  formatarPace,
  formatarTempo,
  melhorTempo5k,
  tempoParaSegundos
} from "./strava";

describe("tempoParaSegundos", () => {
  it("converte minutos e horas", () => {
    expect(tempoParaSegundos("19:59")).toBe(1199);
    expect(tempoParaSegundos("1:02:05")).toBe(3725);
  });

  it.each(["", null, "abc", "20", "19:75", "0:00", "1:2:3:4"])("recusa %j", (texto) => {
    expect(tempoParaSegundos(texto)).toBeNull();
  });
});

describe("formatarTempo e formatarPace", () => {
  it("mostra horas só quando precisa", () => {
    expect(formatarTempo(1530)).toBe("25:30");
    expect(formatarTempo(3725)).toBe("1:02:05");
    expect(formatarTempo(null)).toBe("--");
  });

  it("arredonda sem chegar a 60 segundos", () => {
    expect(formatarTempo(299.7)).toBe("5:00");
  });

  it("formata o pace", () => {
    expect(formatarPace(300)).toBe("5:00/km");
    expect(formatarPace(0)).toBe("--");
  });
});

describe("resultados de 5 km", () => {
  const corrida = (dia, dados) => ({ data: new Date(2026, 11, dia), ...dados });

  it("usa o melhor trecho do Strava, mesmo dentro de um longão", () => {
    const corridas = [corrida(1, { distanciaKm: 12, tempoSegundos: 4000, melhor5kSegundos: 1500 })];
    expect(calcularResultados5k(corridas)[0]).toMatchObject({ tempo5k: 1500, estimado: false });
  });

  it("sem esse dado, ajusta o tempo de uma corrida de cerca de 5 km", () => {
    const corridas = [corrida(1, { distanciaKm: 5.1, tempoSegundos: 1530 })];
    expect(calcularResultados5k(corridas)[0]).toMatchObject({ tempo5k: 1500, estimado: true });
  });

  it("ignora distâncias que não servem de comparação", () => {
    expect(calcularResultados5k([
      corrida(1, { distanciaKm: 3, tempoSegundos: 900 }),
      corrida(2, { distanciaKm: 8, tempoSegundos: 2700 })
    ])).toEqual([]);
  });

  it("ordena por data e acha o melhor tempo", () => {
    const corridas = [
      corrida(9, { distanciaKm: 5, tempoSegundos: 1450 }),
      corrida(2, { distanciaKm: 5, tempoSegundos: 1500 })
    ];
    expect(calcularResultados5k(corridas).map((c) => c.tempo5k)).toEqual([1500, 1450]);
    expect(melhorTempo5k(corridas)).toBe(1450);
    expect(melhorTempo5k([])).toBeNull();
  });
});
