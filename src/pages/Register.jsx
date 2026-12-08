
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  updateProfile
} from "firebase/auth";
import {
  doc,
  setDoc,
  serverTimestamp
} from "firebase/firestore";
import { Eye, EyeOff } from "lucide-react";
import { auth, db } from "../services/firebase";
import { entrarComGoogle, mensagemErroGoogle } from "../services/loginGoogle";
import GoogleButton from "../components/GoogleButton";

function Register() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function cadastrar(e) {
    e.preventDefault();
    setErro("");

    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    try {
      setCarregando(true);

      const resultado = await createUserWithEmailAndPassword(
        auth,
        email,
        senha
      );

      const usuario = resultado.user;

      await updateProfile(usuario, {
        displayName: nome
      });

      await setDoc(doc(db, "users", usuario.uid), {
        nome,
        email: usuario.email,
        meta: "19:59",
        criadoEm: serverTimestamp()
      });

      alert("Conta criada com sucesso!");

    } catch (error) {
      console.error(error);

      if (error.code === "auth/email-already-in-use") {
        setErro("Este e-mail já está cadastrado.");
      } else if (error.code === "auth/invalid-email") {
        setErro("Digite um e-mail válido.");
      } else {
        setErro("Não foi possível criar sua conta. Tente novamente.");
      }
    } finally {
      setCarregando(false);
    }
  }

  async function cadastrarGoogle() {
    setErro("");

    try {
      setCarregando(true);
      await entrarComGoogle();
    } catch (error) {
      console.error(error);
      setErro(mensagemErroGoogle(error));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">

        <h1>RUNTRACKER <span>5K</span></h1>

        <p className="auth-subtitle">
          Crie sua conta e acompanhe sua evolução.
        </p>

        <form onSubmit={cadastrar}>

          <label>Nome completo</label>
          <input
            type="text"
            placeholder="Seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />

          <label>E-mail</label>
          <input
            type="email"
            placeholder="Seu e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Senha</label>

          <div className="password-field">
            <input
              type={mostrarSenha ? "text" : "password"}
              placeholder="Mínimo de 6 caracteres"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              minLength={6}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setMostrarSenha(!mostrarSenha)}
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            >
              {mostrarSenha ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {erro && (
            <p className="auth-error">{erro}</p>
          )}

          <button type="submit" disabled={carregando}>
            {carregando ? "CRIANDO CONTA..." : "CRIAR MINHA CONTA"}
          </button>

        </form>

        <div className="auth-divider">
          <span>ou</span>
        </div>

        <GoogleButton
          onClick={cadastrarGoogle}
          disabled={carregando}
        >
          Cadastrar com Google
        </GoogleButton>

        <p className="auth-footer">
          Sua jornada começa aqui!
        </p>

      </div>
    </div>
  );
}

export default Register;
