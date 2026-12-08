import { authAdmin } from "./firebaseAdmin.js";

// Lê o token do Firebase enviado pelo app e devolve o uid do usuário (ou null)
export async function obterUidDoUsuario(req) {
  const authHeader = req.headers.authorization || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!idToken) return null;

  try {
    const { uid } = await authAdmin.verifyIdToken(idToken);
    return uid;
  } catch {
    return null;
  }
}
