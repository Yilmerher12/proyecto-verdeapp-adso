import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EsqueletoLista, EstadoVacio } from "@/components/EstadosComunes";
import { Tarjeta } from "@/components/Tarjeta";
import type { Notificacion } from "@/hooks/use-notificaciones";
import { useTheme } from "@/hooks/use-theme";
import { tiempoRelativo } from "@/notificaciones/tiempo";
import { ChevronRight } from "lucide-react-native";

// ¿Qué? Tarjeta «Avisos recientes» del Inicio del Residente: las últimas notificaciones, con «Nueva» si no se han leído, su conjunto y cuánto
//       hace.
//       Toda la tarjeta abre la pestaña Avisos.
// ¿Para qué? Saber al abrir la app si pasó algo (rediseño #847, sección 10, issue #887).
// ¿Impacto? La API no dice quién envió cada aviso: se muestra el conjunto, igual que en la campana. Tiene esqueleto,
//           estado vacío y error con «Reintentar»; si ya había avisos, un fallo al actualizar no los borra.
export function TarjetaAvisosRecientes({
  avisos,
  estado,
  alAbrir,
  alReintentar,
}: {
  avisos: Notificacion[];
  estado: "cargando" | "listo" | "error";
  alAbrir: () => void;
  alReintentar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const titulo = t("inicioResidente.avisos.titulo");
  const encabezado = (
    <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
      {titulo}
    </Text>
  );

  if (estado === "cargando") return <EsqueletoLista filas={1} sinMargen />;

  if (estado === "error") {
    return (
      <Tarjeta estilo={styles.tarjeta}>
        {encabezado}
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t("inicioResidente.avisos.errorDeCarga")}
        </Text>
        <Pressable accessibilityRole="button" onPress={alReintentar} style={styles.reintentar}>
          <Text style={{ color: theme.link, fontWeight: "700" }}>{t("estados.reintentar")}</Text>
        </Pressable>
      </Tarjeta>
    );
  }

  const filas = avisos.map((n) => ({
    id: n.id,
    nueva: n.leida ? null : t("notificaciones.nueva"),
    mensaje: n.mensaje,
    detalle: [n.nombre_conjunto, tiempoRelativo(n.created_at, t)].filter(Boolean).join(" · "),
  }));
  const vacio = filas.length === 0;

  return (
    <Tarjeta
      accesibilidad={[
        titulo,
        ...(vacio
          ? [t("inicioResidente.avisos.vacioTitulo")]
          : filas.map((f) => [f.nueva, f.mensaje, f.detalle].filter(Boolean).join(" "))),
      ].join(". ")}
      alPresionar={alAbrir}
      estilo={styles.tarjeta}
      pista={t("inicioResidente.avisos.pistaAbrir")}
    >
      <View style={styles.cabecera}>
        {encabezado}
        <ChevronRight size={18} color={theme.textMuted} />
      </View>
      {vacio ? (
        <EstadoVacio
          titulo={t("inicioResidente.avisos.vacioTitulo")}
          mensaje={t("inicioResidente.avisos.vacio")}
        />
      ) : (
        filas.map((f) => (
          <View key={f.id}>
            {f.nueva && (
              <Text style={{ color: theme.link, fontSize: 12, fontWeight: "700" }}>{f.nueva}</Text>
            )}
            <Text numberOfLines={2} style={{ color: theme.text, fontSize: 15 }}>
              {f.mensaje}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 12 }}>{f.detalle}</Text>
          </View>
        ))
      )}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 16, gap: 10, minHeight: 48 },
  cabecera: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  titulo: { fontSize: 18, fontWeight: "700" },
  reintentar: { minHeight: 44, justifyContent: "center" },
});
