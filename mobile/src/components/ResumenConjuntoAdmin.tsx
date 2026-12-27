import { StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react-native";

import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { CoberturaConjuntoAdmin } from "@/components/CoberturaConjuntoAdmin";
import { CodigoAccesoAdmin } from "@/components/CodigoAccesoAdmin";
import { DesvinculacionConjuntoAdmin } from "@/components/DesvinculacionConjuntoAdmin";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La pestaña «Resumen» del detalle de un conjunto: la información (cobertura y NIT), el código de acceso, «Solicitar otro
//       conjunto» y, al final, apartado, «Dejar de administrar este conjunto».
// ¿Para qué? Es `ResumenConjunto.tsx` de la web, una tarjeta debajo de otra en lugar de dos columnas.
// ¿Impacto? `alActualizado` vuelve a pedir los conjuntos de la pantalla que lo muestra (por ejemplo después de regenerar el código).
export function ResumenConjuntoAdmin({
  conjunto,
  alActualizado,
}: {
  conjunto: ConjuntoAdministrado;
  alActualizado: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View style={{ gap: 14 }}>
      <CoberturaConjuntoAdmin conjunto={conjunto} alActualizado={alActualizado} />
      <CodigoAccesoAdmin
        idConjunto={conjunto.id_conjunto_residencial}
        codigoAcceso={conjunto.codigo_acceso}
        alRegenerar={alActualizado}
      />
      <Tarjeta
        alPresionar={() => router.push("/admin-conjunto/solicitar-otro-conjunto")}
        estilo={styles.fila}
      >
        <Text style={[styles.textoFila, { color: theme.text }]}>
          {t("inicioAdminConjunto.solicitarOtro")}
        </Text>
        <ChevronRight size={18} color={theme.textMuted} />
      </Tarjeta>
      <DesvinculacionConjuntoAdmin
        idConjunto={conjunto.id_conjunto_residencial}
        tieneSolicitudPendiente={conjunto.tiene_solicitud_pendiente}
        alEnviada={alActualizado}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", minHeight: 56 },
  textoFila: { flex: 1, fontSize: 16, fontWeight: "600" },
});
