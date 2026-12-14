import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { FiltrosSoporte } from "@/components/FiltrosSoporte";
import { ListaPaginada } from "@/components/ListaPaginada";
import { TarjetaSoporte } from "@/components/TarjetaSoporte";
import { pedirSoporte } from "@/solicitudes/api";
import type { FiltroEstado, FiltroPrioridad, SoporteItem } from "@/solicitudes/reglas";

// ¿Qué? La lista de consultas de soporte técnico del Administrador del Sistema: pastillas de estado y prioridad arriba y las tarjetas
//       debajo, de a 20 con scroll infinito.
// ¿Para qué? Es el listado de `SoporteTecnico.tsx` de la web. `arriba` recibe las pestañas de la pantalla para que se desplacen
//           junto con la lista y no ocupen una franja fija.
// ¿Impacto? Cambiar un filtro cambia la `clave` y la lista se pide de nuevo desde el principio. Sin filtros, una lista vacía dice
//           «Todavía no hay consultas pendientes»; con filtros, dice que ninguna coincide.
export function ListaSoporte({
  arriba,
  version = 0,
  alAbrir,
}: {
  arriba?: ReactNode;
  version?: number;
  alAbrir?: (item: SoporteItem) => void;
}) {
  const { t } = useTranslation();
  const [estado, setEstado] = useState<FiltroEstado>("PENDIENTES");
  const [prioridad, setPrioridad] = useState<FiltroPrioridad>("TODAS");
  const conFiltros = estado !== "PENDIENTES" || prioridad !== "TODAS";

  return (
    <ListaPaginada<SoporteItem>
      clave={JSON.stringify({ estado, prioridad, version })}
      encabezado={
        <>
          {arriba}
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
