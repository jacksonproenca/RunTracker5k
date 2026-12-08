
import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { useCorridasStrava } from "../services/useCorridasStrava";
import {
  enviarTreinoIntervals,
  montarTreinoIntervals
} from "../services/intervals";

import {
  collection,
  onSnapshot,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";

import {
  Zap,
  Gauge,
  Route,
  Target,
  Watch
} from "lucide-react";

const plano = [
  {
    semana: 1,
    volume: "≈ 15 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "6 × 400 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "6 × 400 m a 3:55–4:00/km",
          "Recuperação: 200 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo / Específico",
        icone: "ritmo",
        titulo: "5 km contínuos",
        detalhes: [
          "5 km a 4:25–4:30/km",
          "+ 4 strides de 100 m"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 2,
    volume: "≈ 17 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "5 × 800 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "5 × 800 m a 4:00/km",
          "Recuperação: 400 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo / Específico",
        icone: "ritmo",
        titulo: "6 km contínuos",
        detalhes: [
          "6 km a 4:20–4:25/km",
          "+ 4 strides de 100 m"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 3,
    volume: "≈ 18 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "8 × 400 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "8 × 400 m a 3:50–3:55/km",
          "Recuperação: 200 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo / Específico",
        icone: "ritmo",
        titulo: "6 km contínuos",
        detalhes: [
          "6 km a 4:15–4:20/km",
          "+ 4 strides"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 4,
    volume: "≈ 19 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "4 × 1.000 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "4 × 1.000 m a 4:00/km",
          "Recuperação: 400 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo / Específico",
        icone: "ritmo",
        titulo: "7 km contínuos",
        detalhes: [
          "7 km a 4:15/km",
          "Ritmo forte e constante"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 5,
    volume: "≈ 20 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "10 × 400 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "10 × 400 m a 3:50/km",
          "Recuperação: 200 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo / Específico",
        icone: "ritmo",
        titulo: "6 km contínuos",
        detalhes: [
          "6 km a 4:10–4:15/km",
          "+ 4 strides"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 6,
    volume: "≈ 22 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "3 × 1.200 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "3 × 1.200 m a 4:00/km",
          "Recuperação: 400 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo / Específico",
        icone: "ritmo",
        titulo: "5 km contínuos",
        detalhes: [
          "5 km a 4:08–4:12/km",
          "+ 4 strides"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 7,
    volume: "≈ 24 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Tiros / VO₂",
        icone: "velocidade",
        titulo: "6 × 800 m",
        detalhes: [
          "Aquecimento: 10 min leve",
          "6 × 800 m a 3:55–4:00/km",
          "Recuperação: 400 m trote",
          "Desaquecimento: 5 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo de prova",
        icone: "ritmo",
        titulo: "5 km contínuos",
        detalhes: [
          "5 km a 4:05/km",
          "+ 4 strides"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  },
  {
    semana: 8,
    volume: "≈ 19 km",
    treinos: [
      {
        dia: "Terça-feira",
        tipo: "Método norueguês",
        icone: "velocidade",
        titulo: "4 × 4 minutos forte",
        detalhes: [
          "Aquecimento: 15 min leve",
          "4 × 4 min forte",
          "Recuperação: 3 min trote",
          "Desaquecimento: 10 min"
        ]
      },
      {
        dia: "Quinta-feira",
        tipo: "Ritmo leve",
        icone: "ritmo",
        titulo: "4 km leves",
        detalhes: [
          "4 km a 5:10–5:30/km",
          "+ 3 strides"
        ]
      },
      {
        dia: "Domingo",
        tipo: "Longão",
        icone: "resistencia",
        titulo: "12 km leve",
        detalhes: ["Ritmo: 5:30–6:30/km"]
      }
    ]
  }
];

const DIA_DA_SEMANA = {
  "Domingo": 0,
  "Segunda-feira": 1,
  "Terça-feira": 2,
  "Quarta-feira": 3,
  "Quinta-feira": 4,
  "Sexta-feira": 5,
  "Sábado": 6
};

// "2026-12-08" -> data local (meia-noite)
function textoParaData(texto) {
  const [ano, mes, dia] = String(texto || "").split("-").map(Number);
  if (!ano || !mes || !dia) return null;
  return new Date(ano, mes - 1, dia);
}

// data -> "2026-12-08"
function dataParaTexto(data) {
  return [
    data.getFullYear(),
    String(data.getMonth() + 1).padStart(2, "0"),
    String(data.getDate()).padStart(2, "0")
  ].join("-");
}

// Data em que o treino cai: o dia da semana certo dentro dos 7 dias
// da semana do plano, contando a partir da data de início
function dataDoTreino(inicio, semana, nomeDoDia) {
  const alvo = DIA_DA_SEMANA[nomeDoDia];
  if (!inicio || alvo === undefined) return null;

  for (let deslocamento = 0; deslocamento < 7; deslocamento++) {
    const data = new Date(inicio);
    data.setDate(inicio.getDate() + (semana - 1) * 7 + deslocamento);
    if (data.getDay() === alvo) return data;
  }

  return null;
}

function semanaDeHoje(inicio) {
  if (!inicio) return 1;

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dias = Math.floor((hoje - inicio) / (24 * 60 * 60 * 1000));

  return Math.min(plano.length, Math.max(1, Math.floor(dias / 7) + 1));
}

function TrainingPlan() {
  const [semanaAtual, setSemanaAtual] = useState(1);
  const [concluidos, setConcluidos] = useState({});
const [salvando, setSalvando] = useState(null);
  const [inicioPlano, setInicioPlano] = useState("");
  const { corridas } = useCorridasStrava();
  const [enviandoRelogio, setEnviandoRelogio] = useState(null);
  const [avisosRelogio, setAvisosRelogio] = useState({});

  // Envia o treino ao Intervals.icu, que repassa ao Zepp e ao relógio
  async function enviarAoRelogio(treino, index) {
    const id = `semana-${semanaAtual}-treino-${index + 1}`;
    const avisar = (texto) =>
      setAvisosRelogio((atuais) => ({ ...atuais, [id]: texto }));

    const data = dataDoTreino(textoParaData(inicioPlano), semanaAtual, treino.dia);
    if (!data) {
      avisar("Escolha a data de início do plano para saber o dia deste treino.");
      return;
    }

    try {
      setEnviandoRelogio(id);
      avisar("");

      await enviarTreinoIntervals({
        id: `s${semanaAtual}-t${index + 1}`,
        data: dataParaTexto(data),
        nome: `${treino.tipo}: ${treino.titulo}`,
        descricao: montarTreinoIntervals(semanaAtual, index)
      });

      avisar(
        `Enviado para ${data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}. ` +
        "Chega ao relógio na próxima sincronização do Zepp."
      );
    } catch (erro) {
      console.error("Erro ao enviar ao relógio:", erro);
      avisar(erro.message || "Não foi possível enviar o treino.");
    } finally {
      setEnviandoRelogio(null);
    }
  }

  // Data de início do plano, salva no perfil do usuário
  useEffect(() => {
    const usuario = auth.currentUser;
    if (!usuario) return;

    getDoc(doc(db, "users", usuario.uid))
      .then((resultado) => {
        const inicio = resultado.exists() ? resultado.data().inicioPlano || "" : "";
        setInicioPlano(inicio);
        setSemanaAtual(semanaDeHoje(textoParaData(inicio)));
      })
      .catch((erro) => console.error("Erro ao carregar início do plano:", erro));
  }, []);

  async function salvarInicioPlano(texto) {
    const usuario = auth.currentUser;
    if (!usuario) return;

    setInicioPlano(texto);
    setSemanaAtual(semanaDeHoje(textoParaData(texto)));

    try {
      await setDoc(
        doc(db, "users", usuario.uid),
        { inicioPlano: texto },
        { merge: true }
      );
    } catch (erro) {
      console.error("Erro ao salvar início do plano:", erro);
      alert("Não foi possível salvar a data de início do plano.");
    }
  }

useEffect(() => {
  const usuario = auth.currentUser;

  if (!usuario) return;

  const referencia = collection(
    db,
    "users",
    usuario.uid,
    "planosConcluidos"
  );

  const cancelar = onSnapshot(
    referencia,
    (snapshot) => {
      const dados = {};

      snapshot.docs.forEach((item) => {
        dados[item.id] = item.data().concluido;
      });

      setConcluidos(dados);
    },
    (erro) => {
      console.error("Erro ao carregar progresso:", erro);
    }
  );

  return () => cancelar();
}, []);

const alternarConclusao = async (treino, index) => {
  const usuario = auth.currentUser;

  if (!usuario) return;

  const id = `semana-${semanaAtual}-treino-${index + 1}`;
  const concluido = !concluidos[id];

  try {
    setSalvando(id);

    const referencia = doc(
      db,
      "users",
      usuario.uid,
      "planosConcluidos",
      id
    );

    await setDoc(referencia, {
      semana: semanaAtual,
      dia: treino.dia,
      tipo: treino.tipo,
      titulo: treino.titulo,
      concluido,
      atualizadoEm: serverTimestamp()
    });

  } catch (erro) {
    console.error("Erro ao salvar conclusão:", erro);
    alert("Não foi possível salvar o progresso.");
  } finally {
    setSalvando(null);
  }
};


  const semana = plano.find(
    item => item.semana === semanaAtual
  );

  // Corridas do Strava agrupadas por dia ("2026-12-08": [...])
  const corridasPorDia = {};
  corridas.forEach((corrida) => {
    if (!corrida.data) return;
    const chave = dataParaTexto(corrida.data);
    (corridasPorDia[chave] = corridasPorDia[chave] || []).push(corrida);
  });

  const inicio = textoParaData(inicioPlano);

  // Situação de cada treino: concluído à mão ou feito no Strava no dia certo
  function situacaoDoTreino(numeroSemana, treino, index) {
    const id = `semana-${numeroSemana}-treino-${index + 1}`;
    const data = dataDoTreino(inicio, numeroSemana, treino.dia);
    const corridasDoDia = data ? corridasPorDia[dataParaTexto(data)] || [] : [];
    const distanciaStrava = corridasDoDia.reduce(
      (total, corrida) => total + (corrida.distanciaKm || 0),
      0
    );

    return {
      id,
      data,
      feitoNoStrava: corridasDoDia.length > 0,
      distanciaStrava,
      concluido: Boolean(concluidos[id]) || corridasDoDia.length > 0
    };
  }

  const totalConcluidos = plano.reduce(
    (total, item) =>
      total + item.treinos.filter(
        (treino, index) => situacaoDoTreino(item.semana, treino, index).concluido
      ).length,
    0
  );

const concluidosSemana = semana.treinos.filter(
  (treino, index) => situacaoDoTreino(semanaAtual, treino, index).concluido
).length;

const progressoGeral = Math.round(
  (totalConcluidos / 24) * 100
);

const progressoSemana = Math.round(
  (concluidosSemana / 3) * 100
);

  const icones = {
    velocidade: <Zap size={22} />,
    ritmo: <Gauge size={22} />,
    resistencia: <Route size={22} />
  };

  return (
    <section className="plan-container">
      <div className="plan-title">
        <div>
          <span>PLANEJAMENTO DE CORRIDA</span>
          <h2>Plano de 8 semanas</h2>
          <p>3 treinos por semana • Terça, quinta e domingo</p>
        </div>
        <Target size={30} />
      </div>

      <div className="plan-start">
        <label htmlFor="inicio-plano">Início do plano</label>
        <input
          id="inicio-plano"
          type="date"
          value={inicioPlano}
          onChange={(e) => salvarInicioPlano(e.target.value)}
        />
        <small>
          {inicioPlano
            ? "Corridas do Strava nos dias do plano marcam o treino como concluído."
            : "Escolha a data de início para o Strava marcar seus treinos sozinho."}
        </small>
      </div>

      <div className="plan-week-selector">
        {plano.map(item => (
          <button
            key={item.semana}
            className={semanaAtual === item.semana ? "active" : ""}
            onClick={() => setSemanaAtual(item.semana)}
          >
            {item.semana}
          </button>
        ))}
      </div>

      <div className="plan-week-info">
        <strong>Semana {semana.semana}</strong>
        <span>Volume aproximado: {semana.volume}</span>
      </div>
      <div className="progress-dashboard">

  <div className="progress-card">
    <div className="progress-card-header">
      <strong>Progresso da semana {semanaAtual}</strong>
      <span>{concluidosSemana}/3 treinos</span>
    </div>

    <div className="progress-bar">
      <div
        className="progress-fill"
        style={{ width: `${progressoSemana}%` }}
      />
    </div>

    <small>{progressoSemana}% concluído</small>
  </div>

  <div className="progress-card">
    <div className="progress-card-header">
      <strong>Progresso geral</strong>
      <span>{totalConcluidos}/24 treinos</span>
    </div>

    <div className="progress-bar">
      <div
        className="progress-fill"
        style={{ width: `${progressoGeral}%` }}
      />
    </div>

    <small>{progressoGeral}% do plano concluído</small>
  </div>

</div>

      <div className="plan-workouts">
        {semana.treinos.map((treino, index) => (
          <article className="plan-workout" key={index}>
            <div className="plan-workout-top">
              <div className="plan-icon">
                {icones[treino.icone]}
              </div>
              <span>
                {treino.dia}
                {(() => {
                  const data = dataDoTreino(inicio, semanaAtual, treino.dia);
                  return data
                    ? ` • ${data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`
                    : "";
                })()}
              </span>
            </div>

            <span className="plan-type">{treino.tipo}</span>

            <h3>{treino.titulo}</h3>

            <ul>
              {treino.detalhes.map((detalhe, i) => (
                <li key={i}>{detalhe}</li>
              ))}
            </ul>
            {(() => {
  const { id, concluido, feitoNoStrava, distanciaStrava } =
    situacaoDoTreino(semanaAtual, treino, index);

  if (feitoNoStrava) {
    return (
      <button
        className="complete-workout-button completed strava-done"
        disabled
        title="Concluído automaticamente por uma corrida do Strava neste dia"
      >
        ✓ Feito no Strava • {distanciaStrava.toFixed(1).replace(".", ",")} km
      </button>
    );
  }

  return (
    <button
      className={`complete-workout-button ${concluido ? "completed" : ""}`}
      onClick={() => alternarConclusao(treino, index)}
      disabled={salvando === id}
    >
      {salvando === id
        ? "Salvando..."
        : concluido
          ? "✓ Treino concluído"
          : "Marcar como concluído"}
    </button>
  );
})()}

            {(() => {
  const id = `semana-${semanaAtual}-treino-${index + 1}`;

  return (
    <>
      <button
        type="button"
        className="send-watch-button"
        onClick={() => enviarAoRelogio(treino, index)}
        disabled={enviandoRelogio === id}
      >
        <Watch size={16} />
        {enviandoRelogio === id ? "Enviando..." : "Enviar ao relógio"}
      </button>

      {avisosRelogio[id] && (
        <small className="send-watch-message">{avisosRelogio[id]}</small>
      )}
    </>
  );
})()}
          </article>
        ))}
      </div>
    </section>
  );
}

export default TrainingPlan;
