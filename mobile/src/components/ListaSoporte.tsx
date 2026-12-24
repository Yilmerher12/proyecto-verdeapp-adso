import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { FiltrosSoporte } from "@/components/FiltrosSoporte";
import { ListaPaginada } from "@/components/ListaPaginada";
import { TarjetaSoporte } from "@/components/TarjetaSoporte";
import { useTheme } from "@/hooks/use-theme";
import { pedirSoporte } from "@/solicitudes/api";
import type { FiltroEstado, FiltroPrioridad, SoporteItem } from "@/solicitudes/reglas";

// ¿Qué? La lista de consultas de soporte técnico del Administrador del Sistema: pastillas de estado y prioridad arriba y las tarjetas
//       debajo, de a 20 con scroll infinito.
// ¿Para qué? Es el listado de `SoporteTecnico.tsx` de la web. Las pestañas van fijas arriba, en la pantalla
//           junto con la lista y no ocupen una franja fija.
// ¿Impacto? Cambiar un filtro cambia la `clave` y la lista se pide de nuevo desde el principio. Sin filtros, una lista vacía dice
//           «Todavía no hay consultas pendientes»; con filtros, dice que ninguna coincide.
export function ListaSoporte({
  aviso,
  version = 0,
  alAbrir,
}: {
  aviso?: string | null;
  version?: number;
  alAbrir?: (item: SoporteItem) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [estado, setEstado] = useState<FiltroEstado>("PENDIENTES");
  const [prioridad, setPrioridad] = useState<FiltroPrioridad>("TODAS");
  const conFiltros = estado !== "PENDIENTES" || prioridad !== "TODAS";

  return (
    <ListaPaginada<SoporteItem>
      clave={JSON.stringify({ estado, prioridad, version })}
      encabezado={
        <>
          {aviso ? (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={[styles.aviso, { backgroundColor: theme.inset, color: theme.text }]}
            >
              {aviso}
            </Text>
          ) : null}
          <FiltrosSoporte
            alCambiarEstado={setEstado}
            alCambiarPrioridad={setPrioridad}
            estado={estado}
            prioridad={prioridad}
          />
        </>
      }
      keyExtractor={(s) => s.id}
      pedir={pedirSoporte(estado, prioridad)}
      renderItem={({ item }) => <TarjetaSoporte alAbrir={alAbrir} item={item} />}
      vacio={
        conFiltros
          ? {
              titulo: t("solicitudes.vacioFiltro"),
              mensaje: t("solicitudes.vacioFiltroMensaje"),
            }
          : { titulo: t("solicitudes.vacio"), mensaje: t("solicitudes.vacioMensaje") }
      }
    />
  );
}

const styles = StyleSheet.create({
  aviso: { marginHorizontal: 16, marginTop: 10, borderRadius: 8, padding: 12 },
});
