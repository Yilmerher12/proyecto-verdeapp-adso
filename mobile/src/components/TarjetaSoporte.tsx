import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { esImagen, urlDeArchivo } from "@/api/archivos";
import { colorDeEstadoSoporte } from "@/components/tonos-de-chip";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import type { SoporteItem } from "@/solicitudes/reglas";

// ¿Qué? Una consulta en la lista del Administrador del Sistema: quién, fecha, conjunto (si hay), una línea, y estado y prioridad.
// ¿Para qué? Son muchas e iguales: en filas de una sola tarjeta se recorren rápido (issue #924).
// ¿Impacto? El estado lleva punto y palabra; la prioridad solo va en rojo cuando es alta. Toda la fila abre el detalle.
export function TarjetaSoporte({
  item,
  alAbrir,
}: {
  item: SoporteItem;
  alAbrir: (item: SoporteItem) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const foto = esImagen(item.url_imagen) ? urlDeArchivo(item.url_imagen) : null;
  const estado = t(`solicitudes.estado.${item.estado}`, { defaultValue: item.estado });
  const prioridad = t(`solicitudes.prioridad.${item.prioridad}`, {
    defaultValue: item.prioridad,
  });
  const conjunto = item.nombre_conjunto || t("solicitudes.sinConjunto");
  const fecha = formatearFecha(item.created_at);
  const color = colorDeEstadoSoporte(item.estado, theme);

  return (
    <Pressable
      accessibilityLabel={t("solicitudes.tarjeta", {
        autor: item.nombre_autor,
        conjunto,
        estado,
        prioridad,
        fecha,
        texto: item.texto,
      })}
      accessibilityRole="button"
      onPress={() => alAbrir(item)}
      style={styles.fila}
    >
      <View style={styles.contenido}>
        <View style={styles.cabecera}>
          <Text style={[styles.autor, { color: theme.text }]}>{item.nombre_autor}</Text>
          <Text style={[styles.menor, { color: theme.textMuted }]}>{fecha}</Text>
        </View>
        {item.nombre_conjunto ? (
          <Text style={[styles.menor, { color: theme.textMuted }]}>{conjunto}</Text>
        ) : null}
        <Text numberOfLines={1} style={{ color: theme.text, fontSize: 15 }}>
          {item.texto}
        </Text>
        <View style={styles.pie}>
          <View style={[styles.punto, { backgroundColor: color }]} />
          <Text style={[styles.estado, { color }]}>{estado}</Text>
          <Text
            style={[
              styles.menor,
              { color: item.prioridad === "ALTA" ? theme.error : theme.textMuted },
              item.prioridad === "ALTA" && styles.alta,
            ]}
          >
            {prioridad}
          </Text>
        </View>
      </View>
      {foto ? (
        <Image
          accessibilityElementsHidden
          contentFit="cover"
          source={{ uri: foto }}
          style={[styles.foto, { backgroundColor: theme.inset }]}
          testID="miniatura-consulta"
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  contenido: { flex: 1, gap: 4 },
  cabecera: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  autor: { flex: 1, fontSize: 15, fontWeight: "700" },
  menor: { fontSize: 13 },
  pie: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  punto: { width: 8, height: 8, borderRadius: 4 },
  estado: { fontSize: 13, fontWeight: "700", marginRight: 4 },
  alta: { fontWeight: "700" },
  foto: { width: 52, height: 52, borderRadius: 10 },
});
