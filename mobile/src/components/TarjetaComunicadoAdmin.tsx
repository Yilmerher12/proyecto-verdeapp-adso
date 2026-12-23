import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import type { ComunicadoAdmin } from "@/comunicados/admin";
import { estaVencido } from "@/comunicados/reglas";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { barraDeTipoComunicado } from "@/components/tonos-de-chip";
import { formatearDiaMes } from "@/fechas/formato";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La tarjeta de un comunicado en la lista del administrador: tipo, «Vence el» o «Venció el», dos líneas del mensaje y una línea
//       con para quién y el conjunto. El resto de los datos está en el detalle (issue #904).
// ¿Para qué? Es una fila de la lista de `AdminConjuntoComunicadosPage.tsx` de la web. Toda la tarjeta abre el comunicado completo.
// ¿Impacto? Un comunicado vencido usa la misma tarjeta, sin atenuar: lo distingue la frase «Venció el». La fecha de expiración es de
//           calendario (UTC), igual que la muestra la web.
export function TarjetaComunicadoAdmin({
  comunicado: c,
  alAbrir,
}: {
  comunicado: ComunicadoAdmin;
  alAbrir?: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const vencido = estaVencido(c.fecha_expiracion);
  const fecha = t(vencido ? "comunicados.admin.vencioEl" : "comunicados.admin.expiraEl", {
    fecha: formatearDiaMes(c.fecha_expiracion.slice(0, 10)),
  });
  const destinatarios = t(`comunicados.destinatarios.${c.destinatarios}`);
  return (
    <Tarjeta
      accesibilidad={[
        t(`comunicados.tipos.${c.tipo}`),
        destinatarios,
        c.nombre_conjunto,
        c.texto,
        fecha,
      ].join(", ")}
      deshabilitado={!alAbrir}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
    >
      <View style={[styles.barra, { backgroundColor: barraDeTipoComunicado(c.tipo, theme) }]} />
      <View style={styles.contenido}>
        <View style={styles.fila}>
          <EtiquetaTipo tipo={c.tipo} />
          <Text style={[styles.menor, { color: theme.textMuted }]}>{fecha}</Text>
        </View>
        <Text numberOfLines={2} style={{ color: theme.text }}>
          {c.texto}
        </Text>
        <Text style={[styles.menor, { color: theme.textMuted }]}>
          {`${destinatarios} · ${c.nombre_conjunto}`}
        </Text>
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    minHeight: 64,
    marginHorizontal: 16,
    marginTop: 10,
  },
  barra: { width: 3, borderRadius: 2 },
  contenido: { flex: 1, gap: 8 },
  fila: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  menor: { fontSize: 12 },
});
