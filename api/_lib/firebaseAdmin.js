import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const bruto = (process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();

if (!bruto) {
  throw new Error("Variável FIREBASE_SERVICE_ACCOUNT não configurada no Vercel.");
}

// Aceita o JSON direto ou o JSON convertido em Base64
const textoJson = bruto.startsWith("{")
  ? bruto
  : Buffer.from(bruto, "base64").toString("utf8");

const serviceAccount = JSON.parse(textoJson);
serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");

const app = getApps().length
  ? getApps()[0]
  : initializeApp({ credential: cert(serviceAccount) });

export const authAdmin = getAuth(app);
export const dbAdmin = getFirestore(app);