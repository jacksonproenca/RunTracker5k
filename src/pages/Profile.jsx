import { useState, useEffect } from "react";
import { updateProfile } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { UserRound, Camera, Save, Activity } from "lucide-react";
import { auth, db } from "../services/firebase";

const CLOUD_NAME = "jzoq0r9b";
const UPLOAD_PRESET = "runtracker_profiles";

function Profile({ usuario, onClose, onProfileSaved }) {
  const [nome, setNome] = useState(usuario.displayName || "");
  const [foto, setFoto] = useState("");
  const [meta, setMeta] = useState("19:59");
  const [melhorTempo, setMelhorTempo] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [conectandoStrava, setConectandoStrava] = useState(false);
  const [mensagem, setMensagem] = useState("");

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
          setMelhorTempo(dados.melhorTempo || "");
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
          meta,
          melhorTempo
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
    const user = auth.currentUser;

    if (!user) {
      setMensagem("Faça login primeiro.");
      return;
    }

    try {
      setConectandoStrava(true);
      setMensagem("");

      const token = await user.getIdToken();

      const resposta = await fetch("/api/strava/connect", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.error || "Erro ao conectar com o Strava.");
      }

      // Leva o usuário para a página de autorização do Strava
      window.location.href = dados.url;

    } catch (error) {
      console.error("Erro ao conectar Strava:", error);
      setMensagem(error.message || "Não foi possível conectar com o Strava.");
      setConectandoStrava(false);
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

        <label>Melhor tempo nos 5 km</label>
        <input
          value={melhorTempo}
          onChange={(e) => setMelhorTempo(e.target.value)}
          placeholder="Ex.: 23:01"
        />

        <button type="submit" disabled={carregando}>
          <Save size={18} />
          {carregando ? "SALVANDO..." : "SALVAR PERFIL"}
        </button>

      </form>

      <button
        type="button"
        onClick={conectarStrava}
        disabled={conectandoStrava}
      >
        <Activity size={18} />
        {conectandoStrava ? "CONECTANDO..." : "CONECTAR STRAVA"}
      </button>

      {mensagem && <p>{mensagem}</p>}

    </div>
  );
}

export default Profile;