
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "./services/firebase";

import Register from "./pages/Register";
import Login from "./pages/Login";
import { garantirPerfilGoogle } from "./services/loginGoogle";
import WorkoutHistory from "./pages/WorkoutHistory";
import TrainingCalendar from "./pages/TrainingCalendar";
import TrainingPlan from "./pages/TrainingPlan";
import Profile from "./pages/Profile";
import GoalCard from "./components/GoalCard";
import InstallButton from "./components/InstallButton";

// Os gráficos (biblioteca recharts) são carregados só quando aparecem na tela,
// deixando a abertura do app mais rápida
const DashboardStats = lazy(() => import("./pages/DashboardStats"));

import {
  Activity,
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
  const [meta, setMeta] = useState("");

  // Meta dos 5 km salva no perfil
  async function carregarMeta(uid) {
    try {
      // Primeiro acesso pelo Google: cria o perfil antes de ler a meta
      if (auth.currentUser?.uid === uid) {
        await garantirPerfilGoogle(auth.currentUser);
      }

      const resultado = await getDoc(doc(db, "users", uid));
      setMeta(resultado.exists() ? resultado.data().meta || "" : "");
    } catch (erro) {
      console.error("Erro ao carregar a meta:", erro);
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUsuario(user);
      setFotoPerfil(user?.photoURL || "");
      setMostrarPerfil(Boolean(user) && abrirPerfilAoEntrar.current);
      if (user) abrirPerfilAoEntrar.current = false;
      if (user) carregarMeta(user.uid);
      else setMeta("");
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
    await carregarMeta(auth.currentUser.uid);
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

          <InstallButton />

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

          <GoalCard meta={meta} />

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

            <Suspense fallback={<p>Carregando análise de desempenho...</p>}>
              <DashboardStats />
            </Suspense>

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
