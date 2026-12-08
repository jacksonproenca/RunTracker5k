
import { useCorridasStrava } from "../services/useCorridasStrava";
import { calcularResultados5k } from "../services/strava";

const PONTOS_NO_GRAFICO = 30;

const dataCurta = (data) =>
  data ? data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

import {
  Route,
  Clock,
  Trophy,
  Activity,
  TrendingUp,
  Target
} from "lucide-react";

function DashboardStats() {
  const { carregando, conectado, corridas, erro, pendentes } = useCorridasStrava();

  const formatarPace = (segundos) => {
    if (!Number.isFinite(segundos) || segundos <= 0) {
      return "--:--";
    }

    const minutos = Math.floor(segundos / 60);
    const resto = Math.round(segundos % 60);

    return `${minutos}:${String(resto).padStart(2, "0")}`;
  };

  const formatarTempo = (segundos) => {
    if (!Number.isFinite(segundos) || segundos <= 0) {
      return "--:--";
    }

    const minutos = Math.floor(segundos / 60);
    const resto = Math.round(segundos % 60);

    return `${minutos}:${String(resto).padStart(2, "0")}`;
  };

  if (carregando) {
    return <p>Carregando análise de desempenho...</p>;
  }

  if (erro) {
    return <p className="history-error">{erro}</p>;
  }

  if (!conectado) {
    return (
      <p>
        Conecte o Strava em Meu perfil para ver a análise
        do seu desempenho.
      </p>
    );
  }

  // Da mais antiga para a mais recente (para os gráficos)
  const todosTreinos = [...corridas]
    .map((corrida) => ({
      ...corrida,
      distancia: corrida.distanciaKm,
      momento: corrida.data?.getTime() || 0
    }))
    .reverse();

  const emOrdemDeData = (a, b) => a.momento - b.momento;

  const distanciaTotal = todosTreinos.reduce(
    (total, treino) =>
      total + Number(treino.distancia || 0),
    0
  );

  const tempoTotal = todosTreinos.reduce(
    (total, treino) =>
      total + Number(treino.tempoSegundos || 0),
    0
  );

  const paceMedio = distanciaTotal > 0
    ? Math.round(tempoTotal / distanciaTotal)
    : 0;

  // Melhor trecho de 5 km de cada corrida (calculado pelo Strava)
  const provas5k = calcularResultados5k(corridas);

  const melhor5k = provas5k.length
    ? Math.min(...provas5k.map(t => t.tempo5k))
    : null;

  const primeiro5k = provas5k.length
    ? provas5k[0].tempo5k
    : null;

  const ultimo5k = provas5k.length
    ? provas5k[provas5k.length - 1].tempo5k
    : null;

  const evolucao5k = provas5k.length >= 2
    ? ((primeiro5k - ultimo5k) / primeiro5k) * 100
    : null;

  // Gráficos: só as corridas mais recentes, para continuarem legíveis
  const dadosPace = todosTreinos
    .filter(t => Number(t.paceSegundos) > 0)
    .sort(emOrdemDeData)
    .slice(-PONTOS_NO_GRAFICO)
    .map((treino) => ({
      treino: dataCurta(treino.data),
      pace: Number(treino.paceSegundos)
    }));

  const dados5k = provas5k
    .slice(-PONTOS_NO_GRAFICO)
    .map((treino) => ({
      resultado: dataCurta(treino.data),
      tempo: treino.tempo5k
    }));

  return (
    <section className="dashboard-stats">

      <h2 className="analysis-main-title">
        Análise de desempenho
      </h2>

      {pendentes > 0 && (
        <p className="analysis-note">
          Importando os detalhes de {pendentes} corridas do Strava.
          Os recordes ficam mais precisos a cada visita.
        </p>
      )}

      <div className="stats-grid">

        <div className="stat-card">
          <Route color="#ff7518" />
          <p>Distância acumulada</p>
          <h3>{distanciaTotal.toFixed(1)} km</h3>
        </div>

        <div className="stat-card">
          <Clock color="#ff7518" />
          <p>Pace médio</p>
          <h3>{formatarPace(paceMedio)}</h3>
        </div>

        <div className="stat-card">
          <Trophy color="#ff7518" />
          <p>Recorde nos 5 km</p>
          <h3>{formatarTempo(melhor5k)}</h3>
        </div>

        <div className="stat-card">
          <Activity color="#ff7518" />
          <p>Corridas no Strava</p>
          <h3>{todosTreinos.length}</h3>
        </div>

      </div>

      <div className="performance-summary">

        <div className="performance-item">
          <Target color="#ff7518" />
          <div>
            <span>Último resultado de 5 km</span>
            <strong>{formatarTempo(ultimo5k)}</strong>
          </div>
        </div>

        <div className="performance-item">
          <TrendingUp color="#ff7518" />
          <div>
            <span>Evolução nos 5 km</span>

            <strong>
              {evolucao5k === null
                ? "Corra 5 km 2 vezes"
                : `${evolucao5k > 0 ? "+" : ""}${evolucao5k.toFixed(1)}%`}
            </strong>
          </div>
        </div>

      </div>

      <div className="training-card performance-chart">

        <h2>Evolução do pace</h2>

        {dadosPace.length === 0 ? (
          <p>Suas corridas do Strava vão aparecer aqui.</p>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={dadosPace}>
              <CartesianGrid stroke="#444" strokeDasharray="3 3" />

              <XAxis
                dataKey="treino"
                stroke="#aaa"
                tick={{ fontSize: 11 }}
              />

              <YAxis
                stroke="#aaa"
                tickFormatter={formatarPace}
                reversed
              />

              <Tooltip
                formatter={value => [
                  `${formatarPace(value)} /km`,
                  "Pace"
                ]}
              />

              <Line
                type="monotone"
                dataKey="pace"
                stroke="#ff7518"
                strokeWidth={3}
                dot={{ fill: "#ff7518", r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}

      </div>

      <div className="training-card performance-chart">

        <h2>Comparação dos resultados de 5 km</h2>

        {dados5k.length === 0 ? (
          <p>
            Corra 5 km com o Strava ligado
            para começar a comparação.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={dados5k}>
              <CartesianGrid stroke="#444" strokeDasharray="3 3" />

              <XAxis
                dataKey="resultado"
                stroke="#aaa"
                tick={{ fontSize: 11 }}
              />

              <YAxis
                stroke="#aaa"
                tickFormatter={formatarTempo}
                reversed
              />

              <Tooltip
                formatter={value => [
                  formatarTempo(value),
                  "Tempo nos 5 km"
                ]}
              />

              <Line
                type="monotone"
                dataKey="tempo"
                stroke="#20b66b"
                strokeWidth={3}
                dot={{ fill: "#20b66b", r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}

      </div>

    </section>
  );
}

export default DashboardStats;
