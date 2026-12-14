import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { comunicadoElegido } from "@/comunicados/admin";
import { DetalleComunicadoAdmin } from "@/components/DetalleComunicadoAdmin";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Pantalla de un comunicado del administrador (`/admin-conjunto/comunicado?id=...`). Se abre al tocar una tarjeta de «Comunicados».
// ¿Para qué? Leerlo completo y eliminarlo. Es otra pantalla que la de lectura de `(comun)/comunicado.tsx`, que usan residentes y recicladores.
// ¿Impacto? Toma el comunicado de lo que se tocó en la lista (`comunicadoElegido`). Si no está, dice que ya no está disponible.
export default function ComunicadoAdmin() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const comunicado = id ? comunicadoElegido(id) : undefined;

  return (
    <Pantalla>
      {comunicado ? (
        <DetalleComunicadoAdmin comunicado={comunicado} />
      ) : (
        <EstadoVacio
          titulo={t("comunicados.admin.noDisponibleTitulo")}
          mensaje={t("comunicados.admin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}
