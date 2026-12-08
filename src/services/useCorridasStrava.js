import { useEffect, useState } from "react";
import { buscarAtividadesStrava } from "./strava";

// O Strava manda o horário local da corrida com um "Z" no final.
// Aqui ele vira uma data com o mesmo dia e hora em que a corrida aconteceu.
function dataLocalDaCorrida(texto) {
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

// Corridas do Strava, prontas para as telas, da mais recente para a mais antiga
export function useCorridasStrava() {
  const [estado, setEstado] = useState({
    carregando: true,
    conectado: false,
    corridas: [],
    erro: ""
  });

  useEffect(() => {
    let ativo = true;

    buscarAtividadesStrava()
      .then((resposta) => {
        if (!ativo) return;

        const corridas = (resposta.atividades || [])
          .map((a) => ({
            id: a.id,
            nome: a.nome,
            tipo: a.tipo,
            data: dataLocalDaCorrida(a.data),
            distanciaKm: a.distanciaKm,
            tempoSegundos: a.tempoSegundos,
            paceSegundos: a.paceSegundosPorKm
          }))
          .sort((a, b) => (b.data?.getTime() || 0) - (a.data?.getTime() || 0));

        setEstado({
          carregando: false,
          conectado: Boolean(resposta.conectado),
          corridas,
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
          erro: erro.message || "Não foi possível carregar as corridas do Strava."
        });
      });

    return () => {
      ativo = false;
    };
  }, []);

  return estado;
}
