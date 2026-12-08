import { useEffect, useState } from "react";
import { Download } from "lucide-react";

// Botão "Instalar app": aparece só quando o navegador permite instalar
// (Chrome no Android/computador) e o app ainda não está instalado.
function InstallButton() {
  const [pedidoInstalacao, setPedidoInstalacao] = useState(null);

  useEffect(() => {
    function aoPoderInstalar(evento) {
      evento.preventDefault();
      setPedidoInstalacao(evento);
    }

    function aoInstalar() {
      setPedidoInstalacao(null);
    }

    window.addEventListener("beforeinstallprompt", aoPoderInstalar);
    window.addEventListener("appinstalled", aoInstalar);

    return () => {
      window.removeEventListener("beforeinstallprompt", aoPoderInstalar);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, []);

  if (!pedidoInstalacao) return null;

  async function instalar() {
    pedidoInstalacao.prompt();
    await pedidoInstalacao.userChoice;
    setPedidoInstalacao(null);
  }

  return (
    <button
      type="button"
      className="profile-button install-button"
      onClick={instalar}
      title="Instalar o RunTracker como app"
    >
      <Download size={17} />
      <span>Instalar app</span>
    </button>
  );
}

export default InstallButton;
