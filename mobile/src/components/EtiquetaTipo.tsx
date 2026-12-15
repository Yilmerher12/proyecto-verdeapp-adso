import { useTranslation } from "react-i18next";

import { Chip } from "@/components/Chip";
import { tonoDeTipoComunicado } from "@/components/tonos-de-chip";
import type { TipoComunicado } from "@/comunicados/organizar";
import { ICONO_TIPO } from "@/comunicados/presentacion";

// ¿Qué? La etiqueta del tipo de un comunicado: ícono y nombre («Urgente», «Convocatoria»...), con el color de su tipo.
// ¿Para qué? La usan la tarjeta del feed y el detalle. Urgente se ve en rojo, Convocatoria en ámbar y Reciclaje en verde; el tipo no
//           depende del color: lleva su ícono y su nombre (issue #826).
export function EtiquetaTipo({ tipo }: { tipo: TipoComunicado }) {
  const { t } = useTranslation();
  return (
    <Chip
      icono={ICONO_TIPO[tipo]}
      texto={t(`comunicados.tipos.${tipo}`)}
      tono={tonoDeTipoComunicado(tipo)}
    />
  );
}
