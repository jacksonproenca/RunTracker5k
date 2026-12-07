
import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../services/firebase";

function Training() {
  const [distancia, setDistancia] = useState("");
  const [tempo, setTempo] = useState("");
  const [tipo, setTipo] = useState("Velocidade");
  const [observacoes, setObservacoes] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");

  async function salvarTreino(e) {
    e.preventDefault();
    setMensagem("");

    const usuario = auth.currentUser;

    if (!usuario) {
      setMensagem("Faça login para registrar um treino.");
      return;
    }

    const km = Number(distancia);
    const partes = tempo.split(":");

    if (
      !Number.isFinite(km) ||
      km <= 0 ||
      partes.length !== 2 ||
      !partes.every(p => /^\d+$/.test(p)) ||
      Number(partes[1]) > 59 ||
      Number(partes[0]) + Number(partes[1]) === 0
    ) {
      setMensagem("Confira a distância e o tempo informado.");
      return;
    }

    const segundos =
      Number(partes[0]) * 60 + Number(partes[1]);

    const pace = segundos / km;

    try {
      setSalvando(true);

      await addDoc(
        collection(db, "users", usuario.uid, "treinos"),
        {
          distancia: km,
          tempo,
          tempoSegundos: segundos,
          paceSegundos: Math.round(pace),
          tipo,
          observacoes,
          criadoEm: serverTimestamp()
        }
      );

      setMensagem("Treino salvo com sucesso!");

      setDistancia("");
      setTempo("");
      setTipo("Velocidade");
      setObservacoes("");

    } catch (error) {
      console.error(error);
      setMensagem("Não foi possível salvar o treino.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="training-card">
      <h2>Registrar treino</h2>

      <form onSubmit={salvarTreino}>
        <label>Distância (km)</label>
        <input
          type="number"
          step="0.01"
          min="0.01"
          value={distancia}
          onChange={e => setDistancia(e.target.value)}
          placeholder="Ex: 5"
          required
        />

        <label>Tempo (minutos:segundos)</label>
        <input
          type="text"
          placeholder="Ex: 23:01"
          value={tempo}
          onChange={e => setTempo(e.target.value)}
          required
        />

        <label>Tipo de treino</label>
        <select
          value={tipo}
          onChange={e => setTipo(e.target.value)}
        >
          <option>Velocidade</option>
          <option>Ritmo / Limiar</option>
          <option>Resistência</option>
          <option>Regenerativo</option>
          <option>Competição</option>
        </select>

        <label>Observações</label>
        <textarea
          value={observacoes}
          onChange={e => setObservacoes(e.target.value)}
          placeholder="Como foi seu treino?"
        />

        <button type="submit" disabled={salvando}>
          {salvando ? "SALVANDO..." : "SALVAR TREINO"}
        </button>

        {mensagem && <p>{mensagem}</p>}
      </form>
    </section>
  );
}

export default Training;
