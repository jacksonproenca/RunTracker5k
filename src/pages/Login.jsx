
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../services/firebase";

function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro("");

    try {
      setCarregando(true);

      await signInWithEmailAndPassword(
        auth,
        email,
        senha
      );

      alert("Login realizado com sucesso!");

    } catch (error) {
      console.error(error);
      setErro("E-mail ou senha incorretos.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-card">

        <h1>RUNTRACKER <span>5K</span></h1>

        <p className="auth-subtitle">
          Bem-vindo de volta!
        </p>

        <form onSubmit={entrar}>

          <label>E-mail</label>
          <input
            type="email"
            placeholder="Seu e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Senha</label>
          <input
            type="password"
            placeholder="Sua senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />

          {erro && (
            <p className="auth-error">{erro}</p>
          )}

          <button type="submit" disabled={carregando}>
            {carregando ? "ENTRANDO..." : "ENTRAR"}
          </button>

        </form>

        <p className="auth-footer">
          Sua evolução continua aqui!
        </p>

      </div>
    </div>
  );
}

export default Login;
