
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

function TrainingCalendar() {
    const [treinos, setTreinos] = useState([]);
    const [mesAtual, setMesAtual] = useState(new Date());

    useEffect(() => {
        const usuario = auth.currentUser;
        if (!usuario) return;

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

        return onSnapshot(consulta, (snapshot) => {
            setTreinos(
                snapshot.docs.map((doc) => ({
                    id: doc.id,
                    ...doc.data(),
                }))
            );
        });
    }, []);

    const ano = mesAtual.getFullYear();
    const mes = mesAtual.getMonth();

    const primeiroDia = new Date(ano, mes, 1).getDay();
    const diasNoMes = new Date(ano, mes + 1, 0).getDate();

    const nomesMeses = [
        "Janeiro", "Fevereiro", "Março", "Abril",
        "Maio", "Junho", "Julho", "Agosto",
        "Setembro", "Outubro", "Novembro", "Dezembro"
    ];

    const treinosPorDia = {};

    treinos.forEach((treino) => {
        const data = treino.criadoEm?.toDate?.();
        if (!data) return;

        const chave = [
            data.getFullYear(),
            data.getMonth(),
            data.getDate()
        ].join("-");

        treinosPorDia[chave] =
            (treinosPorDia[chave] || 0) + Number(treino.distancia || 0);
    });

    const dias = Array.from(
        { length: primeiroDia + diasNoMes },
        (_, index) => {
            if (index < primeiroDia) return null;
            return index - primeiroDia + 1;
        }
    );

    const mudarMes = (valor) => {
        setMesAtual(new Date(ano, mes + valor, 1));
    };

    const distanciaSemana = treinos
        .filter((treino) => {
            const data = treino.criadoEm?.toDate?.();
            if (!data) return false;

            const hoje = new Date();
            const inicioSemana = new Date(hoje);
            inicioSemana.setDate(hoje.getDate() - hoje.getDay());
            inicioSemana.setHours(0, 0, 0, 0);

            return data >= inicioSemana && data <= hoje;
        })
        .reduce((total, treino) => total + Number(treino.distancia || 0), 0);

    return (
        <section className="calendar-card">
            <div className="calendar-header">
                <h2>
                    <CalendarDays size={21} color="#ff7518" />
                    Calendário de treinos
                </h2>

                <div className="calendar-navigation">
                    <button onClick={() => mudarMes(-1)}>
                        <ChevronLeft />
                    </button>

                    <strong>{nomesMeses[mes]} {ano}</strong>

                    <button onClick={() => mudarMes(1)}>
                        <ChevronRight />
                    </button>
                </div>
            </div>

            <div className="calendar-grid">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((dia) => (
                    <div className="calendar-weekday" key={dia}>{dia}</div>
                ))}

                {dias.map((dia, index) => {
                    if (!dia) {
                        return <div key={`vazio-${index}`} />;
                    }

                    const chave = [ano, mes, dia].join("-");
                    const distancia = treinosPorDia[chave];

                    return (
                        <div
                            key={dia}
                            className={`calendar-day ${distancia ? "has-training" : ""}`}
                        >
                            <span>{dia}</span>

                            {distancia && (
                                <small>{distancia.toFixed(1)} km</small>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className="calendar-week-total">
                <span>Quilômetros nesta semana</span>
                <strong>{distanciaSemana.toFixed(1)} km</strong>
            </div>
        </section>
    );
}

export default TrainingCalendar;
