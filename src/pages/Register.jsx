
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

import { auth, db } from "../services/firebase";

function Register() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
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

      // Cria a conta no Firebase Authentication
      const resultado = await createUserWithEmailAndPassword(
        auth,
        email,
        senha
      );

      const usuario = resultado.user;

      // Salva o nome no perfil de autenticação
      await updateProfile(usuario, {
        displayName: nome
      });

      // Cria o perfil do usuário no Firestore
      await setDoc(doc(db, "users", usuario.uid), {
        nome: nome,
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
            placeholder="seuemail@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Senha</label>
          <input
            type="password"
            placeholder="Mínimo de 6 caracteres"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            minLength={6}
            required
          />

          {erro && (
            <p className="auth-error">{erro}</p>
          )}

          <button type="submit" disabled={carregando}>
            {carregando ? "CRIANDO CONTA..." : "CRIAR MINHA CONTA"}
          </button>

        </form>

        <p className="auth-footer">
          Sua jornada começa aqui!
        </p>

      </div>
    </div>
  );
}

export default Register;
