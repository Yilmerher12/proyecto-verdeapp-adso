import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import { AvisosConjuntoAdmin } from "@/components/AvisosConjuntoAdmin";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";
import { RecicladoresConjuntoAdmin } from "@/components/RecicladoresConjuntoAdmin";
import { ResumenConjuntoAdmin } from "@/components/ResumenConjuntoAdmin";
import { useTheme } from "@/hooks/use-theme";

type PestanaConjunto = "resumen" | "avisos" | "recicladores";

// ¿Qué? El detalle de un conjunto que administra la persona: su nombre y dirección, y debajo las pestañas «Resumen», «Avisos» y
//       «Recicladores».
// ¿Para qué? Se muestra en el Inicio, debajo del selector. Es la tarjeta de un conjunto de la web.
// ¿Impacto? «Avisos» muestra cuántos avisos sin leer tiene el conjunto y trae la lista; «Recicladores» trae los autorizados y las
//           invitaciones (issue #796).
//           No trae su propio ScrollView ni margen: el Inicio ya los tiene.
//           `alActualizado` vuelve a pedir los conjuntos cuando algo cambia (código regenerado, datos editados).
export function DetalleConjunto({
  conjunto,
  avisosSinLeer,
  alActualizado,
  conSelector,
}: {
  conjunto: ConjuntoAdministrado;
  avisosSinLeer: number;
  alActualizado: () => Promise<void> | void;
  // ¿Qué? Con selector el nombre ya se lee en él: no se repite.
  conSelector: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [pestana, setPestana] = useState<PestanaConjunto>("resumen");
  const avisos = t("adminConjunto.tabs.avisos");

  return (
    <View style={styles.contenido}>
      {conSelector ? null : (
        <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
          {conjunto.nombre_conjunto}
        </Text>
      )}
      <Text style={{ color: theme.textMuted }}>
        {conjunto.direccion} — {conjunto.nombre_localidad}
      </Text>

      <Pestanas
        pestanas={[
          { id: "resumen", texto: t("adminConjunto.tabs.resumen") },
          { id: "avisos", texto: avisosSinLeer > 0 ? `${avisos} (${avisosSinLeer})` : avisos },
          { id: "recicladores", texto: t("adminConjunto.tabs.recicladores") },
        ]}
        activa={pestana}
        alElegir={setPestana}
      />

      <ContenidoDePestana clave={pestana} llenar={false}>
        {pestana === "resumen" ? (
          <ResumenConjuntoAdmin conjunto={conjunto} alActualizado={alActualizado} />
        ) : pestana === "avisos" ? (
          <AvisosConjuntoAdmin
            idConjunto={conjunto.id_conjunto_residencial}
            alCambio={alActualizado}
          />
        ) : (
          <RecicladoresConjuntoAdmin idConjunto={conjunto.id_conjunto_residencial} />
        )}
      </ContenidoDePestana>
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: { gap: 12 },
  nombre: { fontSize: 22, fontWeight: "700" },
});
