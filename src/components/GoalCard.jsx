import { Target } from "lucide-react";
import { useCorridasStrava } from "../services/useCorridasStrava";
import {
  formatarTempo,
  melhorTempo5k,
  tempoParaSegundos
} from "../services/strava";

const META_PADRAO = "19:59";

function GoalCard({ meta }) {
  const { carregando, corridas } = useCorridasStrava();

  const metaSegundos = tempoParaSegundos(meta) || tempoParaSegundos(META_PADRAO);
  const paceObjetivo = Math.floor(metaSegundos / 5); // arredonda para baixo: garante a meta
  const sub = Math.ceil(metaSegundos / 60);           // 19:59 -> sub-20

  const melhor = melhorTempo5k(corridas);
  const diferenca = melhor ? melhor - metaSegundos : null;

  let situacao = "Corra 5 km com o Strava para comparar.";
  if (carregando) situacao = "Carregando seu melhor tempo...";
  else if (diferenca !== null && diferenca <= 0) situacao = "Meta batida! 🎉";
  else if (diferenca !== null) situacao = `Faltam ${formatarTempo(diferenca)}`;

  return (
    <section className="goal-card">

      <div className="goal-label">
        <Target size={18} />
        META PRINCIPAL
      </div>

      <h2>{formatarTempo(metaSegundos)}</h2>

      <span className="goal-distance">
        5 KM • SUB-{sub}
      </span>

      <div className="goal-footer">
        <span>Pace objetivo</span>
        <strong>{formatarTempo(paceObjetivo)} /km</strong>
      </div>

      <div className="goal-footer goal-progress">
        <span>
          Seu melhor: {melhor ? formatarTempo(melhor) : "--:--"}
        </span>
        <strong>{situacao}</strong>
      </div>

    </section>
  );
}

export default GoalCard;
