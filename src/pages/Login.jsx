
import { useState } from "react";
import {
    signInWithEmailAndPassword,
    sendPasswordResetEmail
} from "firebase/auth";
import { Eye, EyeOff } from "lucide-react";
import { auth } from "../services/firebase";
import { entrarComGoogle, mensagemErroGoogle } from "../services/loginGoogle";
import GoogleButton from "../components/GoogleButton";

function Login() {
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function entrar(e) {
        e.preventDefault();
        setErro("");

        try {
            setCarregando(true);
            await signInWithEmailAndPassword(auth, email, senha);
        } catch (error) {
            console.error(error);
            setErro("E-mail ou senha incorretos.");
        } finally {
            setCarregando(false);
        }
    }

    async function entrarGoogle() {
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

    async function recuperarSenha() {
        if (!email) {
            setErro("Digite seu e-mail para recuperar a senha.");
            return;
        }

        try {
            setErro("");
            await sendPasswordResetEmail(auth, email);
            alert("Enviamos um link de recuperação para seu e-mail!");
        } catch (error) {
            console.error(error);
            setErro("Não foi possível enviar o e-mail. Confira o endereço informado.");
        }
    }

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h1>RUNTRACKER <span>5K</span></h1>

                <p className="auth-subtitle">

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

                    <div className="password-field">
                        <input
                            type={mostrarSenha ? "text" : "password"}
                            placeholder="Sua senha"
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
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

                    <button
                        type="button"
                        className="forgot-password"
                        onClick={recuperarSenha}
                    >
                        Esqueci minha senha
                    </button>

                    {erro && (
                        <p className="auth-error">{erro}</p>
                    )}

                    <button type="submit" disabled={carregando}>
                        {carregando ? "ENTRANDO..." : "ENTRAR"}
                    </button>
                </form>

                <div className="auth-divider">
                    <span>ou</span>
                </div>

                <GoogleButton onClick={entrarGoogle} disabled={carregando} />

                <p className="auth-footer">

                </p>
            </div>
        </div>
    );
}

export default Login;
