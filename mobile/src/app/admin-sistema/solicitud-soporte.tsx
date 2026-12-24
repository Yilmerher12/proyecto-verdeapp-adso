import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { DetalleSoporte } from "@/components/DetalleSoporte";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { soporteElegido } from "@/solicitudes/estado";

// ¿Qué? Pantalla de UNA consulta de soporte (`/admin-sistema/solicitud-soporte?id=...`). Se abre al tocar una tarjeta de «Soporte técnico».
// ¿Para qué? Leerla completa y atenderla: responder, cambiar su estado o su prioridad.
// ¿Impacto? Toma la consulta de lo que se tocó en la lista (`soporteElegido`): el backend no tiene un endpoint para pedir una sola. Si no
//           está (la app se reinició y se llegó directo), dice que ya no está disponible.
export default function SolicitudSoporte() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const elegida = id ? soporteElegido(id) : undefined;

  return (
    <Pantalla sinTeclado>
      {elegida ? (
        <DetalleSoporte inicial={elegida} />
      ) : (
        <EstadoVacio
          titulo={t("solicitudes.detalle.noDisponibleTitulo")}
          mensaje={t("solicitudes.detalle.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}
