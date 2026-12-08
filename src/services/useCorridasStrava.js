import { useEffect, useState } from "react";
import { buscarAtividadesStrava } from "./strava";

// O Strava manda o horário local da corrida com um "Z" no final.
// Aqui ele vira uma data com o mesmo dia e hora em que a corrida aconteceu.
export function dataLocalDaCorrida(texto) {
  const d = new Date(texto);
  if (Number.isNaN(d.getTime())) return null;

  return new Date(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds()
  );
}

export function prepararCorrida(a) {
  return { ...a, data: dataLocalDaCorrida(a.dataLocal) };
}

// Corridas do Strava, prontas para as telas, da mais recente para a mais antiga
export function useCorridasStrava() {
  const [estado, setEstado] = useState({
    carregando: true,
    conectado: false,
    corridas: [],
    pendentes: 0,
    aviso: "",
    erro: ""
  });

  useEffect(() => {
    let ativo = true;

    buscarAtividadesStrava()
      .then((resposta) => {
        if (!ativo) return;

        const corridas = (resposta.atividades || [])
          .map(prepararCorrida)
          .sort((a, b) => (b.data?.getTime() || 0) - (a.data?.getTime() || 0));

        setEstado({
          carregando: false,
          conectado: Boolean(resposta.conectado),
          corridas,
          pendentes: resposta.pendentes || 0,
          aviso: resposta.aviso || "",
          erro: ""
        });
      })
      .catch((erro) => {
        if (!ativo) return;

        console.error("Erro ao buscar corridas do Strava:", erro);
        setEstado({
          carregando: false,
          conectado: false,
          corridas: [],
          pendentes: 0,
          aviso: "",
          erro: erro.message || "Não foi possível carregar as corridas do Strava."
        });
      });

    return () => {
      ativo = false;
    };
  }, []);

  return estado;
}
