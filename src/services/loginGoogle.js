import {
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

const provedorGoogle = new GoogleAuthProvider();

// Sempre mostra a lista de contas, para a pessoa poder trocar de conta Google
provedorGoogle.setCustomParameters({ prompt: "select_account" });

// Erros em que o pop-up não abre (bloqueado ou app instalado na tela inicial):
// nesses casos o login continua pelo redirecionamento da página inteira.
const ERROS_DE_POPUP = [
    "auth/popup-blocked",
    "auth/operation-not-supported-in-this-environment"
];

export async function entrarComGoogle() {
    try {
        await signInWithPopup(auth, provedorGoogle);
    } catch (error) {
        if (ERROS_DE_POPUP.includes(error.code)) {
            await signInWithRedirect(auth, provedorGoogle);
            return;
        }

        throw error;
    }
}

// Quem entra pelo Google pela primeira vez não passou pelo cadastro,
// então cria o perfil com a mesma meta padrão do cadastro por e-mail.
export async function garantirPerfilGoogle(usuario) {
    const entrouPeloGoogle = usuario.providerData.some(
        (provedor) => provedor.providerId === "google.com"
    );

    if (!entrouPeloGoogle) return;

    const referencia = doc(db, "users", usuario.uid);
    const perfil = await getDoc(referencia);

    if (perfil.exists()) return;

    await setDoc(referencia, {
        nome: usuario.displayName || "",
        email: usuario.email,
        meta: "19:59",
        criadoEm: serverTimestamp()
    });
}

export function mensagemErroGoogle(error) {
    if (
        error.code === "auth/popup-closed-by-user" ||
        error.code === "auth/cancelled-popup-request"
    ) {
        return "";
    }

    if (error.code === "auth/unauthorized-domain") {
        return "Este endereço ainda não está liberado para login com Google.";
    }

    return "Não foi possível entrar com o Google. Tente novamente.";
}
