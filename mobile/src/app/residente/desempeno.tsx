import { Text } from "react-native";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { Pantalla } from "@/components/Pantalla";
import { PanelDesempeno } from "@/components/PanelDesempeno";
import { useSesion } from "@/auth/SesionProvider";
import { useTheme } from "@/hooks/use-theme";
import { SEMANAS_DEL_RESUMEN } from "@/hooks/use-resumen-conjunto";

type Historial = components["schemas"]["AuditoriasListResponse"];

// ¿Qué? Pantalla «Desempeño» del Residente: el panel de su conjunto de las últimas 8 semanas (el resumen, la gráfica
//       por semana y las pestañas «Semana», «Todas» y «Por tema»), con el nombre del conjunto arriba.
// ¿Para qué? Se abre desde la tarjeta «Mi conjunto» del Inicio. Es una pantalla interna: lleva flecha de volver y no tiene
//           botón en la barra de abajo.
// ¿Impacto? El Residente solo tiene un conjunto, así que no se manda `id_conjunto` y no hay selector. El período es fijo
//           (8 semanas). «Todas» usa `GET /auditorias-conjunto/historial` con scroll infinito.
async function cargarHistorial(limit: number, offset: number) {
  const { data } = await api.get<Historial>("/api/v1/auditorias-conjunto/historial", {
    params: { limit, offset },
  });
  return data;
}

export default function Desempeno() {
  const theme = useTheme();
  const { t } = useTranslation();
  const conjunto = useSesion().perfil?.nombre_conjunto;
  return (
    <Pantalla>
      <PanelDesempeno
        semanas={SEMANAS_DEL_RESUMEN}
        cargarHistorial={cargarHistorial}
        cabecera={
          conjunto ? (
            <Text style={{ color: theme.textMuted }}>
              {t("desempeno.ultimasSemanas", { semanas: SEMANAS_DEL_RESUMEN, conjunto })}
            </Text>
          ) : null
        }
      />
    </Pantalla>
  );
}
