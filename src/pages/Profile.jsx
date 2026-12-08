import { useState, useEffect } from "react";
import { updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { UserRound, Camera, Save, CircleCheck, Unplug, Watch } from "lucide-react";
import { auth, db } from "../services/firebase";
import {
  obterStatusStrava,
  iniciarConexaoStrava,
  desconectarStrava,
  formatarTempo,
  melhorTempo5k,
  tempoParaSegundos
} from "../services/strava";
import { useCorridasStrava } from "../services/useCorridasStrava";
import {
  obterStatusIntervals,
  conectarIntervals,
  desconectarIntervals
} from "../services/intervals";

const CLOUD_NAME = "jzoq0r9b";
const UPLOAD_PRESET = "runtracker_profiles";

// Mensagens para quando o app volta da tela de autorização do Strava
const MENSAGENS_RETORNO_STRAVA = {
  conectado: "Strava conectado com sucesso! Suas corridas já aparecem no histórico.",
  negado: "Você cancelou a conexão com o Strava.",
  permissao: "Para importar suas corridas, marque a permissão de ver atividades no Strava.",
  expirado: "A autorização demorou demais. Tente conectar novamente.",
  erro: "Não foi possível conectar com o Strava. Tente novamente."
};

function Profile({ usuario, onClose, onProfileSaved, retornoStrava }) {
  const [nome, setNome] = useState(usuario.displayName || "");
  const [foto, setFoto] = useState("");
  const [meta, setMeta] = useState("19:59");
  const { carregando: carregandoCorridas, corridas } = useCorridasStrava();
  const melhor5k = melhorTempo5k(corridas);
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState("");

  // null = verificando | { conectado, atletaNome }
  const [statusStrava, setStatusStrava] = useState(null);
  const [acaoStrava, setAcaoStrava] = useState(""); // "" | "conectando" | "desconectando"
  const [mensagemStrava, setMensagemStrava] = useState(
    MENSAGENS_RETORNO_STRAVA[retornoStrava] || ""
  );

  useEffect(() => {
    async function carregarPerfil() {
      try {
        const referencia = doc(db, "users", usuario.uid);
        const resultado = await getDoc(referencia);

        if (resultado.exists()) {
          const dados = resultado.data();

          setNome(dados.nome || usuario.displayName || "");
          setFoto(dados.foto || usuario.photoURL || "");
          setMeta(dados.meta || "19:59");
        } else {
          setFoto(usuario.photoURL || "");
        }
      } catch (error) {
        console.error("Erro ao carregar perfil:", error);
        setMensagem("Erro ao carregar os dados do perfil.");
      } finally {
        setCarregando(false);
      }
    }

    carregarPerfil();
  }, [usuario]);

  useEffect(() => {
    async function carregarStatusStrava() {
      try {
        setStatusStrava(await obterStatusStrava());
      } catch (error) {
        console.error("Erro ao verificar Strava:", error);
        setStatusStrava({ conectado: false });
        setMensagemStrava("Não foi possível verificar a conexão com o Strava.");
      }
    }

    carregarStatusStrava();
  }, [usuario]);

  // Relógio: ligação com o Intervals.icu (que manda os treinos ao Zepp)
  const [statusIntervals, setStatusIntervals] = useState(null);
  const [chaveIntervals, setChaveIntervals] = useState("");
  const [acaoIntervals, setAcaoIntervals] = useState("");
  const [mensagemIntervals, setMensagemIntervals] = useState("");

  useEffect(() => {
    obterStatusIntervals()
      .then(setStatusIntervals)
      .catch((error) => {
        console.error("Erro ao verificar Intervals.icu:", error);
        setStatusIntervals({ conectado: false });
      });
  }, [usuario]);

  async function ligarIntervals(e) {
    e.preventDefault();

    try {
      setAcaoIntervals("conectando");
      setMensagemIntervals("");
      const resultado = await conectarIntervals(chaveIntervals);
      setStatusIntervals(resultado);
      setChaveIntervals("");
      setMensagemIntervals("Intervals.icu conectado! Agora use \"Enviar ao relógio\" no plano.");
    } catch (error) {
      setMensagemIntervals(error.message || "Não foi possível conectar o Intervals.icu.");
    } finally {
      setAcaoIntervals("");
    }
  }

  async function desligarIntervals() {
    if (!window.confirm("Desconectar o Intervals.icu? Os treinos já enviados continuam lá.")) return;

    try {
      setAcaoIntervals("desconectando");
      setMensagemIntervals("");
      await desconectarIntervals();
      setStatusIntervals({ conectado: false });
      setMensagemIntervals("Intervals.icu desconectado.");
    } catch (error) {
      setMensagemIntervals(error.message || "Não foi possível desconectar.");
    } finally {
      setAcaoIntervals("");
    }
  }

  async function enviarFoto(event) {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;

    const formatosPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!formatosPermitidos.includes(arquivo.type)) {
      setMensagem("Envie uma imagem JPG, PNG ou WEBP.");
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      setMensagem("A imagem deve ter no máximo 2 MB.");
      return;
    }

    try {
      setCarregando(true);
      setMensagem("");

      const dados = new FormData();
      dados.append("file", arquivo);
      dados.append("upload_preset", UPLOAD_PRESET);

      const resposta = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        {
          method: "POST",
          body: dados
        }
      );

      const resultado = await resposta.json();

      if (!resposta.ok) {
        throw new Error(
          resultado.error?.message || "Falha no upload."
        );
      }

      setFoto(resultado.secure_url);
      setMensagem("Nova foto carregada! Clique em Salvar perfil.");

    } catch (error) {
      console.error("Erro no upload:", error);
      setMensagem("Não foi possível enviar a foto.");

    } finally {
      setCarregando(false);
      event.target.value = "";
    }
  }

  async function salvarPerfil(e) {
    e.preventDefault();

    if (!foto) {
      setMensagem("Selecione uma foto antes de salvar.");
      return;
    }

    if (!tempoParaSegundos(meta)) {
      setMensagem("Escreva a meta no formato minutos:segundos, por exemplo 19:59.");
      return;
    }

    try {
      setCarregando(true);
      setMensagem("");

      await updateProfile(auth.currentUser, {
        displayName: nome,
        photoURL: foto
      });

      await setDoc(
        doc(db, "users", usuario.uid),
        {
          nome,
          foto,
          meta: meta.trim()
        },
        { merge: true }
      );

      await auth.currentUser.reload();

      if (onProfileSaved) {
        await onProfileSaved();
      }

      setMensagem("Perfil atualizado com sucesso!");

      if (onClose) {
        onClose();
      }

    } catch (error) {
      console.error("Erro ao salvar perfil:", error);
      setMensagem("Erro ao salvar o perfil.");

    } finally {
      setCarregando(false);
    }
  }

  async function conectarStrava() {
    try {
      setAcaoStrava("conectando");
      setMensagemStrava("");
      await iniciarConexaoStrava(); // sai do app e vai para o Strava
    } catch (error) {
      console.error("Erro ao conectar Strava:", error);
      setMensagemStrava(error.message || "Não foi possível conectar com o Strava.");
      setAcaoStrava("");
    }
  }

  async function desconectar() {
    const confirmou = window.confirm(
      "Desconectar o Strava? Suas corridas do Strava deixam de aparecer no RunTracker. " +
      "Os treinos registrados no app não são apagados."
    );
    if (!confirmou) return;

    try {
      setAcaoStrava("desconectando");
      setMensagemStrava("");
      await desconectarStrava();
      setStatusStrava({ conectado: false });
      setMensagemStrava("Strava desconectado.");
    } catch (error) {
      console.error("Erro ao desconectar Strava:", error);
      setMensagemStrava(error.message || "Não foi possível desconectar o Strava.");
    } finally {
      setAcaoStrava("");
    }
  }

  if (carregando) {
    return (
      <div className="profile-card">
        Carregando perfil...
      </div>
    );
  }

  return (
    <div className="profile-card">

      <h2>Meu perfil</h2>

      <div className="profile-photo">
        {foto ? (
          <img
            src={foto}
            alt="Foto do corredor"
            key={foto}
          />
        ) : (
          <UserRound size={60} />
        )}
      </div>

      <label className="profile-upload">
        <Camera size={18} />
        Alterar foto

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={enviarFoto}
          disabled={carregando}
          hidden
        />
      </label>

      <form onSubmit={salvarPerfil}>

        <label>Nome</label>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
        />

        <label>E-mail</label>
        <input
          value={usuario.email || ""}
          disabled
        />

        <label>Meta nos 5 km</label>
        <input
          value={meta}
          onChange={(e) => setMeta(e.target.value)}
          placeholder="Ex.: 19:59"
        />

        <label>Melhor tempo nos 5 km (pelo Strava)</label>
        <input
          value={
            carregandoCorridas
              ? "Carregando..."
              : melhor5k
                ? formatarTempo(melhor5k)
                : "Ainda sem corrida de 5 km no Strava"
          }
          disabled
        />

        <button type="submit" disabled={carregando}>
          <Save size={18} />
          {carregando ? "SALVANDO..." : "SALVAR PERFIL"}
        </button>

      </form>

      {mensagem && <p>{mensagem}</p>}

      <section className="strava-section">

        <h3>Strava</h3>

        {statusStrava === null ? (
          <p className="strava-status">Verificando conexão...</p>

        ) : statusStrava.conectado ? (
          <>
            <p className="strava-status strava-status-conectado">
              <CircleCheck size={18} />
              {statusStrava.atletaNome
                ? `Conectado como ${statusStrava.atletaNome}`
                : "Strava conectado"}
            </p>

            <button
              type="button"
              className="strava-button strava-button-secundario"
              onClick={desconectar}
              disabled={acaoStrava !== ""}
            >
              <Unplug size={18} />
              {acaoStrava === "desconectando" ? "DESCONECTANDO..." : "DESCONECTAR STRAVA"}
            </button>
          </>

        ) : (
          <>
            <p className="strava-status">
              Conecte sua conta para importar suas corridas automaticamente.
            </p>

            {/* Botão oficial da Strava (regras de marca: não pode ser alterado) */}
            <button
              type="button"
              className="strava-connect-oficial"
              onClick={conectarStrava}
              disabled={acaoStrava !== ""}
              aria-label="Connect with Strava"
            >
              <img
                src="/strava/btn_strava_connect_with_orange.svg"
                alt="Connect with Strava"
                width="237"
                height="48"
              />
            </button>

            {acaoStrava === "conectando" && (
              <p className="strava-status">Abrindo o Strava...</p>
            )}
          </>
        )}

        {mensagemStrava && <p className="strava-mensagem">{mensagemStrava}</p>}

      </section>

      <section className="strava-section">

        <h3>Relógio (Zepp)</h3>

        {statusIntervals === null ? (
          <p className="strava-status">Verificando conexão...</p>

        ) : statusIntervals.conectado ? (
          <>
            <p className="strava-status strava-status-conectado">
              <CircleCheck size={18} />
              {statusIntervals.atletaNome
                ? `Intervals.icu conectado (${statusIntervals.atletaNome})`
                : "Intervals.icu conectado"}
            </p>

            <button
              type="button"
              className="strava-button strava-button-secundario"
              onClick={desligarIntervals}
              disabled={acaoIntervals !== ""}
            >
              <Unplug size={18} />
              {acaoIntervals === "desconectando" ? "DESCONECTANDO..." : "DESCONECTAR INTERVALS.ICU"}
            </button>
          </>

        ) : (
          <form className="intervals-form" onSubmit={ligarIntervals}>
            <p className="strava-status">
              Os treinos do plano vão para o relógio pelo Intervals.icu,
              ligado ao Zepp. Cole aqui a chave de API do Intervals.icu
              (Settings → Developer Settings → API Key).
            </p>

            <input
              type="password"
              value={chaveIntervals}
              onChange={(e) => setChaveIntervals(e.target.value)}
              placeholder="Chave de API do Intervals.icu"
              autoComplete="off"
              required
            />

            <button
              type="submit"
              className="strava-button"
              disabled={acaoIntervals !== "" || !chaveIntervals.trim()}
            >
              <Watch size={18} />
              {acaoIntervals === "conectando" ? "CONECTANDO..." : "CONECTAR INTERVALS.ICU"}
            </button>
          </form>
        )}

        {mensagemIntervals && <p className="strava-mensagem">{mensagemIntervals}</p>}

      </section>

    </div>
  );
}

export default Profile;
