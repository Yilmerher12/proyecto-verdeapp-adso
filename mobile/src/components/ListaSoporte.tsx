import { useState } from "react";
import { useTranslation } from "react-i18next";

import { FiltrosSoporte } from "@/components/FiltrosSoporte";
import { ListaPaginada } from "@/components/ListaPaginada";
import { TarjetaSoporte } from "@/components/TarjetaSoporte";
import { pedirSoporte } from "@/solicitudes/api";
import type { FiltroEstado, FiltroPrioridad, SoporteItem } from "@/solicitudes/reglas";

// ¿Qué? La lista de consultas de soporte técnico del Administrador del Sistema: pastillas de estado y prioridad arriba y las tarjetas
//       debajo, de a 20 con scroll infinito.
// ¿Para qué? Es el listado de `SoporteTecnico.tsx` de la web. Las pestañas van fijas arriba, en la pantalla
//           junto con la lista y no ocupen una franja fija.
// ¿Impacto? Cambiar un filtro cambia la `clave` y la lista se pide de nuevo desde el principio. Sin filtros, una lista vacía dice
//           «Todavía no hay consultas pendientes»; con filtros, dice que ninguna coincide.
export function ListaSoporte({
  version = 0,
  alAbrir,
}: {
  version?: number;
  alAbrir: (item: SoporteItem) => void;
}) {
  const { t } = useTranslation();
  const [estado, setEstado] = useState<FiltroEstado>("PENDIENTES");
  const [prioridad, setPrioridad] = useState<FiltroPrioridad>("TODAS");
  const conFiltros = estado !== "PENDIENTES" || prioridad !== "TODAS";

  return (
    <ListaPaginada<SoporteItem>
      agrupada
      clave={JSON.stringify({ estado, prioridad, version })}
      encabezado={
        <>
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
