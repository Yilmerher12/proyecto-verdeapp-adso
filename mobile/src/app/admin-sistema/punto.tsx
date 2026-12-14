import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { DetallePuntoAdmin } from "@/components/DetallePuntoAdmin";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { puntoElegido } from "@/puntos/admin";

// ¿Qué? Pantalla de UN punto de acopio (`/admin-sistema/punto?id=...`). Se abre al tocar una tarjeta de «Puntos».
// ¿Para qué? Ver su ficha y darlo de baja, reactivarlo o eliminarlo (y, más adelante en este issue, editarlo y ver sus comentarios).
// ¿Impacto? Toma el punto de lo que se tocó en la lista (`puntoElegido`): el backend no tiene un endpoint para pedir uno solo. Si no
//           está (la app se reinició y se llegó directo), dice que ya no está disponible.
export default function Punto() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const elegido = id ? puntoElegido(id) : undefined;

  return (
    <Pantalla>
      {elegido ? (
        <DetallePuntoAdmin punto={elegido} />
      ) : (
        <EstadoVacio
          titulo={t("puntosAdmin.noDisponibleTitulo")}
          mensaje={t("puntosAdmin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}
