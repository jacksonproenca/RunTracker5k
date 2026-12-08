
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { buscarAtividadesStrava } from "../services/strava";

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
  const [corridasStrava, setCorridasStrava] = useState([]);

  // Corridas do Strava (se a conta estiver conectada)
  useEffect(() => {
    let ativo = true;

    buscarAtividadesStrava()
      .then((resposta) => {
        if (!ativo || !resposta.conectado) return;

        setCorridasStrava(
          resposta.atividades.map((a) => ({
            id: `strava-${a.id}`,
            origem: "strava",
            distancia: a.distanciaKm,
            tempoSegundos: a.tempoSegundos,
            paceSegundos: a.paceSegundosPorKm,
            momento: Date.parse(a.data) || 0
          }))
        );
      })
      .catch((erro) => {
        // Sem Strava, a análise continua só com os treinos do app
        console.error("Erro ao carregar corridas do Strava:", erro);
      });

    return () => {
      ativo = false;
    };
  }, []);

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

  // Treinos do app + corridas do Strava, numa lista só
  const todosTreinos = [
    ...treinos.map((treino) => ({
      ...treino,
      origem: "manual",
      momento: treino.criadoEm?.toMillis?.() || 0
    })),
    ...corridasStrava
  ];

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

  // Resultados de 5 km:
  // - treinos do app: distância exatamente 5 km
  // - Strava: corridas entre 4,95 e 5,20 km (o GPS raramente marca 5,00),
  //   com o tempo ajustado proporcionalmente para 5,00 km
  const provas5k = todosTreinos
    .map((treino) => {
      const km = Number(treino.distancia);
      const segundos = Number(treino.tempoSegundos);

      if (!(segundos > 0)) return null;

      if (treino.origem === "strava") {
        if (km < 4.95 || km > 5.2) return null;
        return { ...treino, tempo5k: Math.round(segundos * 5 / km) };
      }

      return km === 5 ? { ...treino, tempo5k: segundos } : null;
    })
    .filter(Boolean)
    .sort(emOrdemDeData);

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

  const dadosPace = todosTreinos
    .filter(t => Number(t.paceSegundos) > 0)
    .sort(emOrdemDeData)
    .map((treino, index) => ({
      treino: `Treino ${index + 1}`,
      pace: Number(treino.paceSegundos)
    }));

  const dados5k = provas5k.map((treino, index) => ({
    resultado: `Resultado ${index + 1}`,
    tempo: treino.tempo5k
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
            Registre uma atividade de 5 km (no app ou no Strava)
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
