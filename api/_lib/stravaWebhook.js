import crypto from "crypto";
import { dbAdmin } from "./firebaseAdmin.js";

// Assinatura do webhook da Strava (uma por app). Fica em config/stravaWebhook.
export const configWebhookRef = () => dbAdmin.collection("config").doc("stravaWebhook");

const NOVA_TENTATIVA_MS = 24 * 60 * 60 * 1000;

// Token de verificação derivado do client secret (não precisa de variável nova)
export function tokenDeVerificacao() {
  return crypto
    .createHash("sha256")
    .update(`runtracker-webhook:${process.env.STRAVA_CLIENT_SECRET || ""}`)
    .digest("hex")
    .slice(0, 32);
}

export function urlDoWebhook() {
  return `${new URL(process.env.STRAVA_REDIRECT_URI).origin}/api/strava/webhook`;
}

// Cria a assinatura na Strava se ainda não existir. Devolve o id dela.
export async function registrarAssinatura() {
  const credenciais = {
    client_id: process.env.STRAVA_CLIENT_ID,
    client_secret: process.env.STRAVA_CLIENT_SECRET,
  };

  const consulta = await fetch(
    `https://www.strava.com/api/v3/push_subscriptions?${new URLSearchParams(credenciais)}`
  );
  const existentes = consulta.ok ? await consulta.json() : [];
  const existente = Array.isArray(existentes)
    ? existentes.find((s) => s.callback_url === urlDoWebhook())
    : null;

  if (existente) {
    await configWebhookRef().set({ assinaturaId: existente.id, atualizadoEm: Date.now() });
    return existente.id;
  }

  // A Strava chama o webhook (GET com hub.challenge) durante este pedido
  const resposta = await fetch("https://www.strava.com/api/v3/push_subscriptions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      ...credenciais,
      callback_url: urlDoWebhook(),
      verify_token: tokenDeVerificacao(),
    }),
  });

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok || !dados.id) {
    await configWebhookRef().set({ assinaturaId: null, ultimaTentativa: Date.now() });
    throw new Error(`Strava não aceitou o webhook (${resposta.status}): ${JSON.stringify(dados)}`);
  }

  await configWebhookRef().set({ assinaturaId: dados.id, atualizadoEm: Date.now() });
  return dados.id;
}

// Garante a assinatura sem atrapalhar quem chamou (no máximo uma tentativa por dia)
export async function garantirAssinatura() {
  try {
    const snap = await configWebhookRef().get();
    const config = snap.exists ? snap.data() : {};

    if (config.assinaturaId) return;
    if (config.ultimaTentativa && Date.now() - config.ultimaTentativa < NOVA_TENTATIVA_MS) return;

    await registrarAssinatura();
  } catch (err) {
    console.error("Erro ao registrar o webhook da Strava:", err);
  }
}
