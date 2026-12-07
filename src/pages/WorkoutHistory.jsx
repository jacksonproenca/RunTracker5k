
import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  orderBy
} from "firebase/firestore";

import { auth, db } from "../services/firebase";

import {
  Clock,
  Route,
  CalendarDays,
  Activity,
  MessageSquare
} from "lucide-react";

function WorkoutHistory() {
  const [treinos, setTreinos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function buscarTreinos() {
      const usuario = auth.currentUser;

      if (!usuario) {
        setCarregando(false);
        return;
      }

      try {
        const referencia = collection(
          db,
          "users",
          usuario.uid,
          "treinos"
        );

        const consulta = query(
          referencia,
          orderBy("criadoEm", "desc")
        );

        const resultado = await getDocs(consulta);

        const lista = resultado.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));

        setTreinos(lista);

      } catch (error) {
        console.error("Erro ao buscar treinos:", error);
        setErro("Não foi possível carregar seu histórico.");
      } finally {
        setCarregando(false);
      }
    }

    buscarTreinos();
  }, []);

  function formatarPace(segundos) {
    if (!Number.isFinite(segundos)) return "--:--";

    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;

    return `${minutos}:${String(resto).padStart(2, "0")}`;
  }

  function formatarData(data) {
    if (!data?.toDate) return "Data indisponível";

    return data.toDate().toLocaleDateString("pt-BR");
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
                <h3>{treino.tipo}</h3>

                <span className="history-date">
                  <CalendarDays size={14} />
                  {formatarData(treino.criadoEm)}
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
