
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { auth, db } from "../services/firebase";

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
  const [treinos, setTreinos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const usuario = auth.currentUser;

    if (!usuario) {
      setCarregando(false);
      return;
    }

    const treinosRef = collection(
      db,
      "users",
      usuario.uid,
      "treinos"
    );

    const consulta = query(
      treinosRef,
      orderBy("criadoEm", "desc")
    );

    const cancelar = onSnapshot(
      consulta,
      (snapshot) => {
        const lista = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));

        setTreinos(lista);
        setCarregando(false);
      },
      (erro) => {
        console.error("Erro ao carregar estatísticas:", erro);
        setCarregando(false);
      }
    );

    return () => cancelar();
  }, []);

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

  const distanciaTotal = treinos.reduce(
    (total, treino) =>
      total + Number(treino.distancia || 0),
    0
  );

  const tempoTotal = treinos.reduce(
    (total, treino) =>
      total + Number(treino.tempoSegundos || 0),
    0
  );

  const paceMedio = distanciaTotal > 0
    ? Math.round(tempoTotal / distanciaTotal)
    : 0;

  const provas5k = [...treinos]
    .filter(treino =>
      Number(treino.distancia) === 5 &&
      Number(treino.tempoSegundos) > 0
    )
    .sort((a, b) => {
      const dataA = a.criadoEm?.toMillis?.() || 0;
      const dataB = b.criadoEm?.toMillis?.() || 0;
      return dataA - dataB;
    });

  const melhor5k = provas5k.length
    ? Math.min(...provas5k.map(t => Number(t.tempoSegundos)))
    : null;

  const primeiro5k = provas5k.length
    ? Number(provas5k[0].tempoSegundos)
    : null;

  const ultimo5k = provas5k.length
    ? Number(provas5k[provas5k.length - 1].tempoSegundos)
    : null;

  const evolucao5k = provas5k.length >= 2
    ? ((primeiro5k - ultimo5k) / primeiro5k) * 100
    : null;

  const dadosPace = [...treinos]
    .filter(t => Number.isFinite(Number(t.paceSegundos)))
    .sort((a, b) => {
      const dataA = a.criadoEm?.toMillis?.() || 0;
      const dataB = b.criadoEm?.toMillis?.() || 0;
      return dataA - dataB;
    })
    .map((treino, index) => ({
      treino: `Treino ${index + 1}`,
      pace: Number(treino.paceSegundos)
    }));

  const dados5k = provas5k.map((treino, index) => ({
    resultado: `Resultado ${index + 1}`,
    tempo: Number(treino.tempoSegundos)
  }));

  return (
    <section className="dashboard-stats">

      <h2 className="analysis-main-title">
        Análise de desempenho
      </h2>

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
          <p>Treinos registrados</p>
          <h3>{treinos.length}</h3>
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
                ? "Registre 2 resultados"
                : `${evolucao5k > 0 ? "+" : ""}${evolucao5k.toFixed(1)}%`}
            </strong>
          </div>
        </div>

      </div>

      <div className="training-card performance-chart">

        <h2>Evolução do pace</h2>

        {dadosPace.length === 0 ? (
          <p>Registre treinos com pace para visualizar a evolução.</p>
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
            Registre uma atividade de exatamente 5 km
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
