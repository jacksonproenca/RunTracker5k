import { useEffect, useState } from "react";
import { useCorridasStrava } from "../services/useCorridasStrava";
import {
  buscarDetalhesCorrida,
  formatarTempo
} from "../services/strava";

import {
  Clock,
  Route,
  CalendarDays,
  Activity,
  ChevronDown,
  ChevronUp,
  Heart,
  Mountain,
  Trophy
} from "lucide-react";

const NOMES_TIPO = {
  Run: "Corrida",
  TrailRun: "Trilha",
  VirtualRun: "Esteira"
};

const POR_VEZ = 20;

function formatarPace(segundos) {
  if (!Number.isFinite(segundos)) return "--:--";

  const minutos = Math.floor(segundos / 60);
  const resto = Math.round(segundos % 60);

  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

function formatarNumero(valor, casas = 0) {
  if (valor == null || !Number.isFinite(valor)) return "--";
  return valor.toFixed(casas).replace(".", ",");
}

function DetalhesCorrida({ id }) {
  const [estado, setEstado] = useState({ carregando: true, corrida: null, erro: "" });

  useEffect(() => {
    let ativo = true;

    buscarDetalhesCorrida(id)
      .then((corrida) => {
        if (ativo) setEstado({ carregando: false, corrida, erro: "" });
      })
      .catch((erro) => {
        if (ativo) {
          setEstado({
            carregando: false,
            corrida: null,
            erro: erro.message || "Não foi possível carregar os detalhes."
          });
        }
      });

    return () => {
      ativo = false;
    };
  }, [id]);

  if (estado.carregando) {
    return <p className="run-details-message">Carregando detalhes...</p>;
  }

  if (estado.erro) {
    return <p className="run-details-message history-error">{estado.erro}</p>;
  }

  const c = estado.corrida;
  const parciais = c.parciais || [];
  const paceMaisRapido = Math.min(
    ...parciais.filter((p) => p.distanciaKm >= 0.5).map((p) => p.paceSegundos)
  );

  return (
    <div className="run-details">

      <div className="run-details-grid">
        <div>
          <Heart size={16} />
          <small>FC média / máx.</small>
          <strong>
            {formatarNumero(c.fcMedia)} / {formatarNumero(c.fcMax)} bpm
          </strong>
        </div>

        <div>
          <Mountain size={16} />
          <small>Elevação</small>
          <strong>{formatarNumero(c.elevacaoM)} m</strong>
        </div>

        <div>
          <Activity size={16} />
          <small>Cadência</small>
          <strong>{formatarNumero(c.cadencia)} ppm</strong>
        </div>

        <div>
          <Trophy size={16} />
          <small>Melhor 1 km / 5 km</small>
          <strong>
            {c.melhor1kSegundos ? formatarTempo(c.melhor1kSegundos) : "--"}
            {" / "}
            {c.melhor5kSegundos ? formatarTempo(c.melhor5kSegundos) : "--"}
          </strong>
        </div>
      </div>

      {parciais.length > 0 && (
        <table className="run-splits">
          <thead>
            <tr>
              <th>Km</th>
              <th>Pace</th>
              <th>FC</th>
              <th>Elev.</th>
            </tr>
          </thead>
          <tbody>
            {parciais.map((p) => (
              <tr
                key={p.km}
                className={p.paceSegundos === paceMaisRapido ? "run-split-best" : ""}
              >
                <td>
                  {p.distanciaKm < 0.95
                    ? `${formatarNumero(p.distanciaKm, 2)}`
                    : p.km}
                </td>
                <td>{formatarPace(p.paceSegundos)}/km</td>
                <td>{formatarNumero(p.fcMedia)}</td>
                <td>
                  {p.elevacaoM == null
                    ? "--"
                    : `${p.elevacaoM > 0 ? "+" : ""}${formatarNumero(p.elevacaoM)} m`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Link para a atividade original (texto exigido pelas regras da Strava) */}
      <a
        className="view-on-strava"
        href={`https://www.strava.com/activities/${id}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        View on Strava
      </a>

    </div>
  );
}

function WorkoutHistory() {
  const { carregando, conectado, corridas, erro, aviso } = useCorridasStrava();
  const [quantidade, setQuantidade] = useState(POR_VEZ);
  const [aberta, setAberta] = useState(null);

  if (carregando) {
    return (
      <section className="history-container">
        <p>Carregando suas corridas do Strava...</p>
      </section>
    );
  }

  const visiveis = corridas.slice(0, quantidade);

  return (
    <section className="history-container">

      <div className="history-header">
        <div>
          <h2>Histórico de treinos</h2>
          <p>
            {corridas.length > 0
              ? `${corridas.length} corridas importadas do Strava`
              : "Suas corridas importadas do Strava"}
          </p>
        </div>

        <Activity size={25} color="#ff7518" />
      </div>

      {erro && <p className="history-error">{erro}</p>}
      {aviso && <p className="history-error">{aviso}</p>}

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

          {visiveis.map((corrida) => {
            const estaAberta = aberta === corrida.id;

            return (
              <article className="history-item" key={corrida.id}>

                <button
                  type="button"
                  className="history-item-toggle"
                  onClick={() => setAberta(estaAberta ? null : corrida.id)}
                  aria-expanded={estaAberta}
                >
                  <div className="history-item-header">
                    <h3>{corrida.nome}</h3>

                    <span className="history-date">
                      <CalendarDays size={14} />
                      {corrida.data
                        ? corrida.data.toLocaleDateString("pt-BR")
                        : "Data indisponível"}
                      {NOMES_TIPO[corrida.tipo] && ` • ${NOMES_TIPO[corrida.tipo]}`}
                      {estaAberta ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </span>
                  </div>

                  <div className="history-stats">

                    <div className="history-stat">
                      <Route size={18} />
                      <small>Distância</small>
                      <strong>{formatarNumero(corrida.distanciaKm, 2)} km</strong>
                    </div>

                    <div className="history-stat">
                      <Clock size={18} />
                      <small>Tempo</small>
                      <strong>{formatarTempo(corrida.tempoSegundos)}</strong>
                    </div>

                    <div className="history-stat">
                      <Activity size={18} />
                      <small>Pace médio</small>
                      <strong>{formatarPace(corrida.paceSegundos)}</strong>
                    </div>

                  </div>
                </button>

                {estaAberta && <DetalhesCorrida id={corrida.id} />}

              </article>
            );
          })}

          {quantidade < corridas.length && (
            <button
              type="button"
              className="history-more-button"
              onClick={() => setQuantidade(quantidade + POR_VEZ)}
            >
              Mostrar mais ({corridas.length - quantidade} restantes)
            </button>
          )}

        </div>
      )}

    </section>
  );
}

export default WorkoutHistory;
