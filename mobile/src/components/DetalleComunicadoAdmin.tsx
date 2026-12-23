import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react-native";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { avisarCambioDeComunicados, type ComunicadoAdmin } from "@/comunicados/admin";
import { estaVencido } from "@/comunicados/reglas";
import { Chip } from "@/components/Chip";
import { EtiquetaTipo } from "@/components/EtiquetaTipo";
import { Fila } from "@/components/Fila";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { Tarjeta } from "@/components/Tarjeta";
import { VentanaConfirmacion } from "@/components/VentanaConfirmacion";
import { Espacios } from "@/constants/theme";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El comunicado completo del administrador en dos tarjetas: una con el tipo, el estado («Vigente» o «Vencido»), el texto y la
//       imagen; otra, «Detalles», con para quién, conjunto, creado, evento (solo Convocatoria) y vence. En la barra de arriba van
//       «Editar» y la papelera roja de eliminar (issue #904).
// ¿Para qué? Es la pantalla de detalle de la sección 12 de la investigación del rediseño. Eliminar es la única otra acción, por eso es
//           un ícono directo y no un menú «⋯» con una sola opción.
// ¿Impacto? Eliminar siempre pide confirmación y dice quién dejará de verlo. El botón de confirmar es verde porque el rojo ya salió en
//           la papelera (sección 9.5). Al eliminar bien se avisa a la lista y se vuelve a ella; si falla, el motivo sale dentro de la
//           ventana, que no se cierra, para reintentar.
export function DetalleComunicadoAdmin({ comunicado: c }: { comunicado: ComunicadoAdmin }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const vencido = estaVencido(c.fecha_expiracion);
  const k = "comunicados.admin";

  async function eliminar() {
    setEliminando(true);
    setError(null);
    try {
      await api.delete(`/api/v1/comunicados/${c.id_comunicado}`);
      avisarCambioDeComunicados(t(`${k}.eliminado`));
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.deleteError`), t));
      setEliminando(false);
    }
  }

  const filas = [
    [t(`${k}.detalle.para`), t(`comunicados.destinatarios.${c.destinatarios}`)],
    [t(`${k}.detalle.conjunto`), c.nombre_conjunto],
    [t(`${k}.detalle.creado`), formatearFecha(c.created_at)],
    ...(c.tipo === "CONVOCATORIA" && c.fecha_evento
      ? [[t(`${k}.detalle.evento`), formatearDiaMes(c.fecha_evento)]]
      : []),
    [
      t(vencido ? `${k}.detalle.vencio` : `${k}.detalle.vence`),
      formatearDiaMes(c.fecha_expiracion.slice(0, 10)),
    ],
  ];

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.barra}>
              <Pressable
                accessibilityLabel={t(`${k}.editar`)}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/admin-conjunto/editar-comunicado",
                    params: { id: c.id_comunicado },
                  })
                }
                style={styles.botonBarra}
              >
                <Text style={[styles.editar, { color: theme.link }]}>{t(`${k}.editarCorto`)}</Text>
              </Pressable>
              <Pressable
                accessibilityLabel={t(`${k}.eliminar`)}
                accessibilityRole="button"
                onPress={() => {
                  setError(null);
                  setConfirmando(true);
                }}
                style={styles.botonBarra}
              >
                <Trash2 color={theme.peligro} size={22} />
              </Pressable>
            </View>
          ),
        }}
      />

      <Tarjeta>
        <View style={styles.chips}>
          <EtiquetaTipo tipo={c.tipo} />
          <Chip texto={t(vencido ? `${k}.detalle.vencido` : `${k}.detalle.vigente`)} />
          {c.editado ? (
            <Text style={[styles.editado, { color: theme.textMuted }]}>
              {t("comunicados.editedBadge")}
            </Text>
          ) : null}
        </View>
        <Text selectable style={[styles.texto, { color: theme.text }]}>
          {c.texto}
        </Text>
        <MiniaturaImagen ruta={c.url_adjunto} />
      </Tarjeta>

      <Tarjeta>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t(`${k}.detalle.titulo`)}
        </Text>
        {filas.map(([nombre, valor], i) => (
          <Fila key={nombre} primera={i === 0}>
            <View style={styles.dato}>
              <Text style={{ color: theme.textMuted }}>{nombre}</Text>
              <Text style={[styles.valor, { color: theme.text }]}>{valor}</Text>
            </View>
          </Fila>
        ))}
      </Tarjeta>

      <VentanaConfirmacion
        alCancelar={() => setConfirmando(false)}
        alConfirmar={() => void eliminar()}
        confirmar={t(`${k}.deleteConfirm.confirm`)}
        enviando={eliminando}
        error={error}
        mensaje={`${t(`${k}.deleteConfirm.dejaranDeVerlo.${c.destinatarios}`)} ${t(`${k}.deleteConfirm.warning`)}`}
        titulo={t(`${k}.deleteConfirm.title`)}
        visible={confirmando}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  barra: { flexDirection: "row", alignItems: "center", paddingRight: Espacios.s },
  botonBarra: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: Espacios.s,
    alignItems: "center",
    justifyContent: "center",
  },
  editar: { fontSize: 16, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: Espacios.s },
  editado: { fontSize: 12, fontStyle: "italic" },
  texto: { fontSize: 16, lineHeight: 24 },
  titulo: { fontSize: 15, fontWeight: "700" },
  dato: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: Espacios.m,
  },
  valor: { flexShrink: 1, textAlign: "right", fontWeight: "600" },
});
