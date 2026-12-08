
import { useState, useEffect, useRef } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";

import { auth } from "./services/firebase";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Training from "./pages/Training";
import WorkoutHistory from "./pages/WorkoutHistory";
import DashboardStats from "./pages/DashboardStats";
import TrainingCalendar from "./pages/TrainingCalendar";
import TrainingPlan from "./pages/TrainingPlan";
import Profile from "./pages/Profile";

import {
  Activity,
  Target,
  LogOut,
  CalendarDays,
  Dumbbell,
  UserRound
} from "lucide-react";

import "./App.css";

// Lê (e tira da barra de endereço) o ?strava=... que o servidor manda
// quando o usuário volta da tela de autorização do Strava
function lerRetornoStrava() {
  const parametros = new URLSearchParams(window.location.search);
  const valor = parametros.get("strava");

  if (valor) {
    parametros.delete("strava");
    const resto = parametros.toString();
    window.history.replaceState(
      {},
      "",
      window.location.pathname + (resto ? `?${resto}` : "") + window.location.hash
    );
  }

  return valor || "";
}

const RETORNO_STRAVA_INICIAL = lerRetornoStrava();

function App() {
  const [usuario, setUsuario] = useState(null);
  const [fotoPerfil, setFotoPerfil] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [mostrarCadastro, setMostrarCadastro] = useState(false);
  const [mostrarPerfil, setMostrarPerfil] = useState(false);
  const [retornoStrava, setRetornoStrava] = useState(RETORNO_STRAVA_INICIAL);

  // Abre o perfil uma vez, logo após voltar do Strava, para mostrar o resultado
  const abrirPerfilAoEntrar = useRef(Boolean(RETORNO_STRAVA_INICIAL));

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUsuario(user);
      setFotoPerfil(user?.photoURL || "");
      setMostrarPerfil(Boolean(user) && abrirPerfilAoEntrar.current);
      if (user) abrirPerfilAoEntrar.current = false;
      setCarregando(false);
    });

    return () => unsubscribe();
  }, []);

  function fecharPerfil() {
    setMostrarPerfil(false);
    setRetornoStrava("");
  }

  async function atualizarUsuario() {
    if (!auth.currentUser) return;

    await auth.currentUser.reload();

    setFotoPerfil(auth.currentUser.photoURL || "");
  }

  if (carregando) {
    return (
      <div className="auth-container">
        Carregando...
      </div>
    );
  }

  if (!usuario) {
    return (
      <div className="auth-screen">
        <div className="auth-content">

          {mostrarCadastro ? <Register /> : <Login />}

          <button
            className="auth-switch"
            onClick={() => setMostrarCadastro(!mostrarCadastro)}
          >
            {mostrarCadastro
              ? "Já tenho conta - Entrar"
              : "Criar minha conta"}
          </button>

        </div>
      </div>
    );
  }

  return (
    <div className="app">

      <header className="header">

        <div className="brand">

          <div className="brand-icon">
            <Activity size={25} />
          </div>

          <div>
            <h1>RUNTRACKER <span>5K</span></h1>
            <p>Seu desempenho, sua evolução.</p>
          </div>

        </div>

        <div className="header-actions">

          <button
            className="profile-button"
            onClick={() => (mostrarPerfil ? fecharPerfil() : setMostrarPerfil(true))}
          >
            {fotoPerfil ? (
              <img
                src={fotoPerfil}
                alt="Foto do perfil"
                className="header-profile-photo"
              />
            ) : (
              <UserRound size={18} />
            )}

            <span>
              {mostrarPerfil ? "Fechar perfil" : "Meu Perfil"}
            </span>
          </button>

          <button
            className="logout-button"
            onClick={() => signOut(auth)}
            title="Sair da conta"
          >
            <LogOut size={17} />
            <span>Sair</span>
          </button>

        </div>

      </header>

      {mostrarPerfil && (
        <Profile
          usuario={usuario}
          onClose={fecharPerfil}
          onProfileSaved={atualizarUsuario}
          retornoStrava={retornoStrava}
        />
      )}

      {!mostrarPerfil && (
        <main className="dashboard-content">

          <div className="welcome-section">

            <p>PAINEL DO CORREDOR</p>

            <h2>
              Olá, {usuario.displayName || usuario.email?.split("@")[0]}!
            </h2>

            <span>
              Acompanhe seus treinos e sua evolução.
            </span>

          </div>

          <section className="goal-card">

            <div className="goal-label">
              <Target size={18} />
              META PRINCIPAL
            </div>

            <h2>19:59</h2>

            <span className="goal-distance">
              5 KM • SUB-20
            </span>

            <div className="goal-footer">
              <span>Pace objetivo</span>
              <strong>3:59 /km</strong>
            </div>

          </section>

          <section className="training-days-card">

            <div className="section-heading">
              <Dumbbell size={20} />
              <h2>Minha rotina de treinos</h2>
            </div>

            <div className="training-days-grid">

              <div className="training-day">
                <span>TERÇA-FEIRA</span>
                <strong>Velocidade</strong>
              </div>

              <div className="training-day">
                <span>QUINTA-FEIRA</span>
                <strong>Ritmo / Limiar</strong>
              </div>

              <div className="training-day">
                <span>DOMINGO</span>
                <strong>Resistência</strong>
              </div>

            </div>

          </section>

          <section className="dashboard-section">

            <div className="section-heading">
              <Activity size={20} />
              <h2>Minha evolução</h2>
            </div>

            <DashboardStats />

          </section>

          <section className="dashboard-section">

            <div className="section-heading">
              <Dumbbell size={20} />
              <h2>Meu plano de treinamento</h2>
            </div>

            <TrainingPlan />

          </section>

          <section className="dashboard-section">

            <div className="section-heading">
              <CalendarDays size={20} />
              <h2>Meu calendário</h2>
            </div>

            <TrainingCalendar />

          </section>

          <section className="dashboard-section">

            <div className="section-heading">
              <Dumbbell size={20} />
              <h2>Registrar atividade</h2>
            </div>

            <Training />

          </section>

          <section className="dashboard-section">

            <div className="section-heading">
              <Activity size={20} />
              <h2>Histórico de treinos</h2>
            </div>

            <WorkoutHistory />

          </section>

        </main>
      )}

      <footer className="app-footer">
        RUNTRACKER 5K

        <span>
          PERFORMANCE • EVOLUÇÃO • CONQUISTAS
        </span>
      </footer>

    </div>
  );
}

export default App;
