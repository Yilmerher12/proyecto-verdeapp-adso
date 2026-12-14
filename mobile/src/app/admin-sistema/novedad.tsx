import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { DetalleNovedadAdmin } from "@/components/DetalleNovedadAdmin";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";
import { novedadElegida } from "@/novedades/admin";

// ¿Qué? Pantalla de UNA novedad (`/admin-sistema/novedad?id=...`). Se abre al tocar una tarjeta de «Novedades».
// ¿Para qué? Leerla completa y archivarla (y, más adelante en este issue, editarla).
// ¿Impacto? Toma la novedad de lo que se tocó en la lista (`novedadElegida`): el backend no tiene un endpoint para pedir una sola. Si
//           no está (la app se reinició y se llegó directo), dice que ya no está disponible.
export default function Novedad() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const elegida = id ? novedadElegida(id) : undefined;

  return (
    <Pantalla>
      {elegida ? (
        <DetalleNovedadAdmin novedad={elegida} />
      ) : (
        <EstadoVacio
          titulo={t("novedades.admin.noDisponibleTitulo")}
          mensaje={t("novedades.admin.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}
