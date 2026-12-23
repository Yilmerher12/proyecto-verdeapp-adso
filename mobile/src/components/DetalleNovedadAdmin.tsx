import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { abrirVideo } from "@/api/abrir-archivo";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Chip } from "@/components/Chip";
import { Fila } from "@/components/Fila";
import { formatearFecha, formatearFechaCompleta } from "@/fechas/formato";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { Tarjeta } from "@/components/Tarjeta";
import { VentanaConfirmacion } from "@/components/VentanaConfirmacion";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { enlaceDeVideo } from "@/api/youtube";
import { archivarNovedad, avisarCambioDeNovedades } from "@/novedades/admin";
import { diasParaExpirar, type NovedadAdmin } from "@/novedades/reglas";
import { Archive, Clock, SquarePlay } from "lucide-react-native";

// ¿Qué? La novedad completa en tres tarjetas (issue #905): el mensaje (con estado, imagen y video), «A quién llega» y «Fechas». En la
//       barra de arriba van «Editar» y el ícono de archivar.
// ¿Para qué? Es la tarjeta de `AdminNovedadesPage.tsx` de la web, con sus acciones en una pantalla aparte. Las acciones van arriba, como
//           en el detalle de un comunicado.
// ¿Impacto? Archivar saca la novedad de lo que ven todos los roles y NO se puede deshacer: la ventana lo dice y confirma en rojo, porque
//           el ícono que la abre no es de peligro (sección 9.5). Una archivada no ofrece acciones. Si archivar sale bien, se avisa a la
//           lista y se vuelve a ella; si el servidor rechaza, el motivo sale dentro de la ventana.
export function DetalleNovedadAdmin({ novedad: n }: { novedad: NovedadAdmin }) {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const [archivando, setArchivando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dias = diasParaExpirar(n);
  const alcance =
    n.alcance === "TODOS"
      ? t("novedades.admin.form.paraTodos")
      : t(`novedades.alcances.${n.alcance}`, { defaultValue: n.alcance });
  const hayVideo = enlaceDeVideo(n.url_video) !== null;

  async function archivar() {
    setEnviando(true);
    setError(null);
    try {
      await archivarNovedad(n.id_novedad);
      avisarCambioDeNovedades(t("novedades.admin.archivadaAviso"));
      router.back();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("novedades.admin.archivarError"), t));
      setEnviando(false);
    }
  }

  const filas = (datos: [string, string][]) =>
    datos.map(([nombre, valor], i) => (
      <Fila key={nombre} primera={i === 0}>
        <View style={styles.dato}>
          <Text style={{ color: theme.textMuted }}>{nombre}</Text>
          <Text style={[styles.valor, { color: theme.text }]}>{valor}</Text>
        </View>
      </Fila>
    ));
  const titulo = (texto: string) => (
    <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
      {texto}
    </Text>
  );

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Stack.Screen
        options={{
          headerRight: () =>
            n.archivada ? null : (
              <View style={styles.barra}>
                <Pressable
                  accessibilityLabel={t("novedades.admin.editar")}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/admin-sistema/editar-novedad",
                      params: { id: n.id_novedad },
                    })
                  }
                  style={styles.botonBarra}
                >
                  <Text style={[styles.editar, { color: theme.link }]}>
                    {t("novedades.admin.editarCorto")}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityLabel={t("novedades.admin.archivar")}
                  accessibilityRole="button"
                  onPress={() => {
                    setError(null);
                    setArchivando(true);
                  }}
                  style={styles.botonBarra}
                >
                  <Archive color={theme.text} size={22} />
                </Pressable>
              </View>
            ),
        }}
      />

      <Tarjeta>
        {dias !== null || n.archivada || n.editado ? (
          <View style={styles.chips}>
            {dias !== null ? (
              <Chip
                icono={Clock}
                texto={t("novedades.admin.expiraPronto", { count: dias })}
                tono="aviso"
              />
            ) : null}
            {n.archivada ? <Chip icono={Archive} texto={t("novedades.admin.archivada")} /> : null}
            {n.editado ? (
              <Text style={[styles.editado, { color: theme.textMuted }]}>
                {t("comunicados.editedBadge")}
              </Text>
            ) : null}
          </View>
        ) : null}
        <Text selectable style={[styles.texto, { color: theme.text }]}>
          {n.texto}
        </Text>
        <MiniaturaImagen ruta={n.url_adjunto} />
        {hayVideo ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void abrirVideo(n.url_video)}
            style={[styles.enlace, { borderColor: theme.borderControl }]}
          >
            <SquarePlay size={18} color={theme.link} />
            <Text style={{ color: theme.link, fontWeight: "600" }}>{t("avisos.verVideo")}</Text>
          </Pressable>
        ) : null}
      </Tarjeta>

      <Tarjeta>
        {titulo(t("novedades.admin.detalle.aQuien"))}
        {filas([
          [t("novedades.admin.llegaA"), alcance],
          [
            t("novedades.admin.conjuntos"),
            n.conjuntos.length === 0
              ? t("novedades.admin.destino.todos")
              : n.conjuntos.map((c) => c.nombre_conjunto).join(" · "),
          ],
        ])}
      </Tarjeta>

      <Tarjeta>
        {titulo(t("novedades.admin.detalle.fechas"))}
        {filas([
          [t("novedades.admin.detalle.creada"), formatearFecha(n.created_at)],
          [
            t("novedades.admin.detalle.expira"),
            formatearFechaCompleta(n.fecha_expiracion.slice(0, 10)),
          ],
        ])}
      </Tarjeta>

      {n.archivada ? (
        <Tarjeta>
          <Text style={{ color: theme.textMuted }}>{t("novedades.admin.estaArchivada")}</Text>
        </Tarjeta>
      ) : null}

      <VentanaConfirmacion
        alCancelar={() => setArchivando(false)}
        alConfirmar={() => void archivar()}
        color="rojo"
        confirmar={t("novedades.admin.archivarSi")}
        enviando={enviando}
        error={error}
        mensaje={t("novedades.admin.archivarCuerpo")}
        titulo={t("novedades.admin.archivarTitulo")}
        visible={archivando}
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
  dato: { flexDirection: "row", justifyContent: "space-between", gap: Espacios.m },
  valor: { flexShrink: 1, textAlign: "right", fontWeight: "600" },
  enlace: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
});
