import { View } from "react-native";

import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { CoberturaConjuntoAdmin } from "@/components/CoberturaConjuntoAdmin";
import { CodigoAccesoAdmin } from "@/components/CodigoAccesoAdmin";
import { DatosConjuntoAdmin } from "@/components/DatosConjuntoAdmin";
import { DesvinculacionConjuntoAdmin } from "@/components/DesvinculacionConjuntoAdmin";

// ¿Qué? La pestaña «Resumen» del detalle de un conjunto: la cobertura, el código de acceso, los datos del conjunto y, al final, apartado,
//       «Dejar de administrar este conjunto».
// ¿Para qué? Es `ResumenConjunto.tsx` de la web, una tarjeta debajo de otra en lugar de dos columnas.
// ¿Impacto? `alActualizado` vuelve a pedir los conjuntos de la pantalla que lo muestra (por ejemplo después de regenerar el código).
export function ResumenConjuntoAdmin({
  conjunto,
  alActualizado,
}: {
  conjunto: ConjuntoAdministrado;
  alActualizado: () => Promise<void> | void;
}) {
  return (
    <View style={{ gap: 14 }}>
      <CoberturaConjuntoAdmin conjunto={conjunto} />
      <CodigoAccesoAdmin
        idConjunto={conjunto.id_conjunto_residencial}
        codigoAcceso={conjunto.codigo_acceso}
        alRegenerar={alActualizado}
      />
      <DatosConjuntoAdmin conjunto={conjunto} />
      <DesvinculacionConjuntoAdmin
        idConjunto={conjunto.id_conjunto_residencial}
        tieneSolicitudPendiente={conjunto.tiene_solicitud_pendiente}
        alEnviada={alActualizado}
      />
    </View>
  );
}
