import crypto from "crypto";
import { authAdmin, dbAdmin } from "../_lib/firebaseAdmin.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  const clientId = process.env.STRAVA_CLIENT_ID;
  const redirectUri = process.env.STRAVA_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return res.status(500).json({ error: "Configurações do Strava não encontradas." });
  }

  // Identifica o usuário logado pelo token do Firebase
  const authHeader = req.headers.authorization || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!idToken) {
    return res.status(401).json({ error: "Usuário não autenticado." });
  }

  let uid;
  try {
    ({ uid } = await authAdmin.verifyIdToken(idToken));
  } catch {
    return res.status(401).json({ error: "Sessão inválida. Faça login novamente." });
  }

  // Código aleatório de uso único que liga esta autorização ao usuário
  const state = crypto.randomBytes(24).toString("hex");
  await dbAdmin.collection("stravaOAuthStates").doc(state).set({
    uid,
    createdAt: Date.now(),
  });

  const authorizationUrl = new URL("https://www.strava.com/oauth/authorize");
  authorizationUrl.searchParams.set("client_id", clientId);
  authorizationUrl.searchParams.set("redirect_uri", redirectUri);
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("approval_prompt", "auto");
  authorizationUrl.searchParams.set("scope", "read,activity:read_all");
  authorizationUrl.searchParams.set("state", state);

  return res.status(200).json({ url: authorizationUrl.toString() });
}