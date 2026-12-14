import { useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";

import { temaElegido } from "@/agenda/estado";
import { DetalleTemaAgenda } from "@/components/DetalleTemaAgenda";
import { EstadoVacio } from "@/components/EstadosComunes";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Pantalla de un tema de la agenda (`/admin-conjunto/tema-agenda?id=...`). Se abre al tocar una tarjeta de «Agenda».
// ¿Para qué? Leerlo completo, archivarlo, devolverlo a «Por tratar» o eliminarlo.
// ¿Impacto? Toma el tema de lo que se tocó en la lista (`temaElegido`): el backend no tiene un endpoint para pedir un solo tema. Si
//           no está (la app se reinició y se llegó directo), dice que ya no está disponible.
export default function TemaAgenda() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const elegido = id ? temaElegido(id) : undefined;

  return (
    <Pantalla>
      {elegido ? (
        <DetalleTemaAgenda elegido={elegido} />
      ) : (
        <EstadoVacio
          titulo={t("agenda.noDisponibleTitulo")}
          mensaje={t("agenda.noDisponibleMensaje")}
        />
      )}
    </Pantalla>
  );
}
