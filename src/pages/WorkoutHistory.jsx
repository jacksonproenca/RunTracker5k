import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  orderBy
} from "firebase/firestore";

import { auth, db } from "../services/firebase";
import { buscarAtividadesStrava, formatarTempo } from "../services/strava";

import {
  Clock,
  Route,
  CalendarDays,
  Activity,
  MessageSquare
} from "lucide-react";

const estiloSeloStrava = {
  display: "inline-block",
  marginLeft: 8,
  padding: "2px 8px",
  borderRadius: 999,
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: 0.5,
  color: "#fff",
  background: "#fc4c02",
  verticalAlign: "middle"
};

function WorkoutHistory() {
  const [treinos, setTreinos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [avisoStrava, setAvisoStrava] = useState("");

  useEffect(() => {
    async function buscarTreinosManuais(usuario) {
      const referencia = collection(db, "users", usuario.uid, "treinos");
      const consulta = query(referencia, orderBy("criadoEm", "desc"));
      const resultado = await getDocs(consulta);

      return resultado.docs.map((doc) => {
        const dados = doc.data();
        const data = dados.criadoEm?.toDate ? dados.criadoEm.toDate() : null;

        return {
          id: `manual-${doc.id}`,
          origem: "manual",
          titulo: dados.tipo,
          data,
          dataTexto: data ? data.toLocaleDateString("pt-BR") : "Data indisponível",
          distancia: dados.distancia,
          tempo: dados.tempo,
          paceSegundos: dados.paceSegundos,
          observacoes: dados.observacoes
        };
      });
    }

    async function buscarTreinosStrava() {
      const resposta = await buscarAtividadesStrava();

      if (!resposta.conectado) {
        setAvisoStrava("Conecte o Strava em Meu perfil para ver suas corridas aqui.");
        return [];
      }

      return resposta.atividades.map((a) => {
        // start_date_local já vem no horário local da corrida
        const data = new Date(a.data);

        return {
          id: `strava-${a.id}`,
          origem: "strava",
          titulo: a.nome,
          data,
          dataTexto: data.toLocaleDateString("pt-BR", { timeZone: "UTC" }),
          distancia: a.distanciaKm.toFixed(2).replace(".", ","),
          tempo: formatarTempo(a.tempoSegundos),
          paceSegundos: a.paceSegundosPorKm,
          observacoes: ""
        };
      });
    }

    async function buscarTreinos() {
      const usuario = auth.currentUser;

      if (!usuario) {
        setCarregando(false);
        return;
      }

      // Busca os dois ao mesmo tempo; um erro no Strava não esconde os treinos manuais
      const [manuais, strava] = await Promise.allSettled([
        buscarTreinosManuais(usuario),
        buscarTreinosStrava()
      ]);

      let lista = [];

      if (manuais.status === "fulfilled") {
        lista = lista.concat(manuais.value);
      } else {
        console.error("Erro ao buscar treinos:", manuais.reason);
        setErro("Não foi possível carregar seu histórico.");
      }

      if (strava.status === "fulfilled") {
        lista = lista.concat(strava.value);
      } else {
        console.error("Erro ao buscar Strava:", strava.reason);
        setAvisoStrava(strava.reason?.message || "Não foi possível carregar as corridas do Strava.");
      }

      lista.sort((a, b) => (b.data?.getTime() || 0) - (a.data?.getTime() || 0));

      setTreinos(lista);
      setCarregando(false);
    }

    buscarTreinos();
  }, []);

  function formatarPace(segundos) {
    if (!Number.isFinite(segundos)) return "--:--";

    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;

    return `${minutos}:${String(resto).padStart(2, "0")}`;
  }

  if (carregando) {
    return (
      <section className="history-container">
        <p>Carregando seus treinos...</p>
      </section>
    );
  }

  return (
    <section className="history-container">

      <div className="history-header">
        <div>
          <h2>Histórico de treinos</h2>
          <p>Acompanhe sua evolução</p>
        </div>

        <Activity size={25} color="#ff7518" />
      </div>

      {erro && <p className="history-error">{erro}</p>}
      {avisoStrava && <p className="history-error">{avisoStrava}</p>}

      {treinos.length === 0 ? (
        <div className="history-empty">
          <Route size={35} />
          <h3>Nenhum treino registrado</h3>
          <p>Registre seu primeiro treino e acompanhe sua evolução.</p>
        </div>
      ) : (
        <div className="history-list">

          {treinos.map((treino) => (

            <article className="history-item" key={treino.id}>

              <div className="history-item-header">
                <h3>
                  {treino.titulo}
                  {treino.origem === "strava" && (
                    <span style={estiloSeloStrava}>STRAVA</span>
                  )}
                </h3>

                <span className="history-date">
                  <CalendarDays size={14} />
                  {treino.dataTexto}
                </span>
              </div>

              <div className="history-stats">

                <div className="history-stat">
                  <Route size={18} />
                  <small>Distância</small>
                  <strong>{treino.distancia} km</strong>
                </div>

                <div className="history-stat">
                  <Clock size={18} />
                  <small>Tempo</small>
                  <strong>{treino.tempo}</strong>
                </div>

                <div className="history-stat">
                  <Activity size={18} />
                  <small>Pace médio</small>
                  <strong>
                    {formatarPace(treino.paceSegundos)}
                  </strong>
                </div>

              </div>

              {treino.observacoes && (
                <div className="history-observation">
                  <MessageSquare size={15} />
                  <span>{treino.observacoes}</span>
                </div>
              )}

            </article>

          ))}

        </div>
      )}

    </section>
  );
}

export default WorkoutHistory;
