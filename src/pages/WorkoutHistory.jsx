import { useCorridasStrava } from "../services/useCorridasStrava";
import { formatarTempo } from "../services/strava";

import {
  Clock,
  Route,
  CalendarDays,
  Activity
} from "lucide-react";

const NOMES_TIPO = {
  Run: "Corrida",
  TrailRun: "Trilha",
  VirtualRun: "Esteira"
};

function WorkoutHistory() {
  const { carregando, conectado, corridas, erro } = useCorridasStrava();

  function formatarPace(segundos) {
    if (!Number.isFinite(segundos)) return "--:--";

    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;

    return `${minutos}:${String(resto).padStart(2, "0")}`;
  }

  if (carregando) {
    return (
      <section className="history-container">
        <p>Carregando suas corridas do Strava...</p>
      </section>
    );
  }

  return (
    <section className="history-container">

      <div className="history-header">
        <div>
          <h2>Histórico de treinos</h2>
          <p>Suas corridas importadas do Strava</p>
        </div>

        <Activity size={25} color="#ff7518" />
      </div>

      {erro && <p className="history-error">{erro}</p>}

      {corridas.length === 0 ? (
        <div className="history-empty">
          <Route size={35} />

          {!erro && !conectado ? (
            <>
              <h3>Strava não conectado</h3>
              <p>Conecte o Strava em Meu perfil para ver suas corridas aqui.</p>
            </>
          ) : (
            <>
              <h3>Nenhuma corrida encontrada</h3>
              <p>Suas próximas corridas no Strava vão aparecer aqui.</p>
            </>
          )}
        </div>
      ) : (
        <div className="history-list">

          {corridas.map((corrida) => (

            <article className="history-item" key={corrida.id}>

              <div className="history-item-header">
                <h3>{corrida.nome}</h3>

                <span className="history-date">
                  <CalendarDays size={14} />
                  {corrida.data
                    ? corrida.data.toLocaleDateString("pt-BR")
                    : "Data indisponível"}
                  {NOMES_TIPO[corrida.tipo] && ` • ${NOMES_TIPO[corrida.tipo]}`}
                </span>
              </div>

              <div className="history-stats">

                <div className="history-stat">
                  <Route size={18} />
                  <small>Distância</small>
                  <strong>
                    {corrida.distanciaKm.toFixed(2).replace(".", ",")} km
                  </strong>
                </div>

                <div className="history-stat">
                  <Clock size={18} />
                  <small>Tempo</small>
                  <strong>{formatarTempo(corrida.tempoSegundos)}</strong>
                </div>

                <div className="history-stat">
                  <Activity size={18} />
                  <small>Pace médio</small>
                  <strong>
                    {formatarPace(corrida.paceSegundos)}
                  </strong>
                </div>

              </div>

            </article>

          ))}

        </div>
      )}

    </section>
  );
}

export default WorkoutHistory;
