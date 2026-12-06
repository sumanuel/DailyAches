import { useEffect } from "react";
import { useUser } from "../context/UserContext";
import { useToast } from "./ToastProvider";
import { showMessage } from "../utils/confirm";

// Says what happened when records that were waiting got sent. Draws nothing.
const OfflineNotice = () => {
  const { flushNotice } = useUser();
  const toast = useToast();

  useEffect(() => {
    if (!flushNotice) return;
    const { sent, rejected } = flushNotice;
    if (sent > 0) {
      toast(
        "Ya hay conexión",
        sent === 1 ? "Se envió 1 registro pendiente" : `Se enviaron ${sent} registros pendientes`,
      );
    }
    if (rejected.length > 0) {
      const list = rejected
        .map((r) => `${r.pain} de ${r.personName}: ${r.error || "no se aceptó"}`)
        .join("\n");
      showMessage("No se pudo enviar", list);
    }
    // Each notice is told once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flushNotice]);

  return null;
};

export default OfflineNotice;
