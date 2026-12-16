<div align="center">

# 🏃 RunTracker 5K

**Acompanhe sua evolução nos 5 km com as corridas do Strava, um plano de treino de 8 semanas e envio dos treinos ao relógio.**

[![Acessar o app](https://img.shields.io/badge/Acessar-runtracker5k-ff7a1a?style=for-the-badge)](https://runtracker5k.vercel.app)

[![CI](https://github.com/jacksonproenca/RunTracker5k/actions/workflows/ci.yml/badge.svg)](https://github.com/jacksonproenca/RunTracker5k/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-ffca28?logo=firebase&logoColor=black)
![Strava](https://img.shields.io/badge/Strava-API-fc4c02?logo=strava&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel)
![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-5a0fc8)

</div>

---

## 📖 Sobre o projeto

O **RunTracker 5K** é um aplicativo web para quem treina para baixar o tempo nos 5 km. Ele se conecta à conta do **Strava**, traz as corridas automaticamente, calcula o melhor tempo de 5 km e mostra quanto falta para a meta (por padrão, **19:59**, ou seja, abaixo de 20 minutos).

Além do histórico, o app traz um **plano de treino de 8 semanas** e pode enviar cada treino para o **relógio (Zepp/Amazfit)** por meio do Intervals.icu. Funciona como aplicativo instalável (PWA) no celular.

## 📸 Demonstração

![Painel com a meta dos 5 km](docs/painel.png)

![Evolução com recorde, pace médio e gráfico](docs/evolucao.png)

<sub>Telas com dados de exemplo.</sub>

## 🚀 Funcionalidades

### 📊 Evolução
- Melhor tempo de 5 km, com a diferença para a meta.
- Gráfico de evolução dos últimos resultados (Recharts).
- O melhor trecho de 5 km é lido do Strava (*best effort*), inclusive quando está dentro de uma corrida mais longa.

### 🏅 Meta
- Meta de tempo definida no perfil (ex.: `19:59`).
- Cartão com o pace objetivo e a situação: quanto falta ou "Meta batida! 🎉".

### 📜 Histórico de treinos
- Todas as corridas do Strava, com detalhes de cada uma e parciais por quilômetro.
- Link para ver a atividade no Strava.

### 🗓️ Plano de treino e calendário
- Plano de **8 semanas**, com volume crescente (de cerca de 15 km a 24 km por semana, com semana final mais leve).
- Treinos de tiros, ritmo, longão e rodagem, com aquecimento, séries e recuperação.
- Marcação dos treinos concluídos e calendário da semana.

### ⌚ Envio ao relógio (Intervals.icu → Zepp)
- Envia os treinos do plano para o Intervals.icu, que repassa ao relógio.
- A chave de API do usuário fica guardada só no servidor.

### 🔄 Integração com o Strava
- Conexão por OAuth, com o botão oficial *Connect with Strava*.
- **Webhook** que recebe novas corridas automaticamente, sem precisar atualizar a página.
- O usuário pode desconectar a conta a qualquer momento.

### 📱 Aplicativo instalável (PWA)
- Manifest, ícones e service worker.
- Telas abrem com a última versão salva quando está sem internet.
- Botão de instalação dentro do app.

### 🔐 Conta
- Cadastro e login com e-mail e senha ou com a conta Google (Firebase Authentication).
- Perfil com foto, meta e conexões (Strava e relógio).

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| [React 19](https://react.dev/) | Interface |
| [Vite](https://vite.dev/) | Desenvolvimento e build |
| [Recharts](https://recharts.org/) | Gráficos de evolução |
| [Lucide React](https://lucide.dev/) | Ícones |
| [Firebase Authentication](https://firebase.google.com/docs/auth) | Login |
| [Cloud Firestore](https://firebase.google.com/docs/firestore) | Banco de dados |
| [Firebase Admin](https://firebase.google.com/docs/admin/setup) | Acesso do servidor aos dados protegidos |
| [Vercel Functions](https://vercel.com/docs/functions) | API do servidor (`/api`) |
| [API do Strava](https://developers.strava.com/) | Corridas e webhook |
| [Intervals.icu](https://intervals.icu/) | Envio de treinos ao relógio |

## 🏗️ Como funciona

```text
Navegador (React)  ──►  /api (Vercel Functions)  ──►  Strava / Intervals.icu
        │                        │
        ▼                        ▼
Firebase Auth + Firestore   Firebase Admin (dados protegidos)
```

O navegador nunca vê os segredos do Strava nem os tokens dos usuários. Todas as chamadas a esses serviços passam pelas funções em `/api`, que confirmam quem é o usuário pelo token do Firebase.

## 🗂️ Estrutura do projeto

```text
api/
├── strava/        # connect, callback, status, activities, activity, disconnect, webhook
├── intervals.js   # ligação com o Intervals.icu
└── _lib/          # autenticação, Firebase Admin, tokens e regras do Strava
src/
├── pages/         # Login, Register, Dashboard, histórico, calendário, plano, perfil
├── components/    # GoalCard, InstallButton
└── services/      # firebase, strava, intervals e hook de corridas
public/            # manifest, ícones, service worker e botão do Strava
firestore.rules    # regras de segurança do banco
```

## 🔒 Segurança

- No Firestore, cada usuário só acessa o próprio perfil e as próprias subcoleções (`users/{uid}`). Veja [`firestore.rules`](firestore.rules).
- As coleções `stravaTokens`, `stravaOAuthStates`, `stravaCorridas` e `intervalsContas` ficam **bloqueadas para o navegador**. Só o servidor, com o Firebase Admin, acessa.
- Os segredos (`STRAVA_CLIENT_SECRET`, conta de serviço do Firebase) ficam em variáveis de ambiente do servidor e **nunca** devem ir para o repositório.

## ⚙️ Variáveis de ambiente

Configure no painel da Vercel (e em um arquivo `.env.local` para testes locais com a Vercel CLI):

| Variável | Descrição |
|---|---|
| `STRAVA_CLIENT_ID` | ID do aplicativo criado no [Strava API](https://www.strava.com/settings/api) |
| `STRAVA_CLIENT_SECRET` | Segredo do aplicativo no Strava |
| `STRAVA_REDIRECT_URI` | URL de retorno da autorização, apontando para `/api/strava/callback` |
| `FIREBASE_SERVICE_ACCOUNT` | Chave da conta de serviço do Firebase (JSON, ou o mesmo JSON em Base64) |

## 💻 Executar localmente

Pré-requisito: [Node.js](https://nodejs.org/) 20.19 ou superior.

```bash
git clone https://github.com/jacksonproenca/RunTracker5k.git
cd RunTracker5k
npm install
npm run dev
```

O `npm run dev` abre só a interface. As rotas de `/api` (Strava e Intervals.icu) rodam como funções da Vercel. Para testá-las localmente, use a [Vercel CLI](https://vercel.com/docs/cli) (`vercel dev`) com as variáveis de ambiente acima.

### Usando o seu próprio projeto Firebase

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/).
2. Ative **Authentication** e **Firestore Database**.
3. Troque o `firebaseConfig` em `src/services/firebase.js` pelos dados do seu app web.
4. Publique `firestore.rules` em *Firestore Database → Regras*.
5. Gere uma chave de conta de serviço e use-a em `FIREBASE_SERVICE_ACCOUNT`.

## 📜 Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera a versão de produção em `dist/` |
| `npm run preview` | Visualiza a versão de produção |
| `npm test` | Roda os testes (Vitest), sem precisar de internet |
| `npm run lint` | Verifica o código com ESLint |

## 👨‍💻 Autor

Desenvolvido por **Jackson Proenca** como projeto prático com React, Firebase e integrações com APIs externas.

[![GitHub](https://img.shields.io/badge/GitHub-jacksonproenca-181717?logo=github)](https://github.com/jacksonproenca)

## 📄 Licença

Projeto desenvolvido para fins de aprendizado e demonstração de portfólio.

---

<sub>Strava é uma marca da Strava, Inc. Este projeto não é afiliado nem endossado pela Strava.</sub>
