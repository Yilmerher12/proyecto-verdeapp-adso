import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import { formatearFecha } from "@/fechas/formato";
import { Chip } from "@/components/Chip";
import { bandaDePrioridad, tonoDeEstadoSoporte, tonoDePrioridad } from "@/components/tonos-de-chip";
import { useTheme } from "@/hooks/use-theme";
import type { SoporteItem } from "@/solicitudes/reglas";

const ICONO_PRIORIDAD = { ios: "flag", android: "flag" } as const;

const ICONO_DEL_ESTADO = {
  NUEVA: { ios: "circle.fill", android: "fiber_manual_record" },
  EN_REVISION: { ios: "eye", android: "visibility" },
  RESUELTA: { ios: "checkmark.circle", android: "check_circle" },
} as const;

// ¿Qué? La tarjeta de una consulta de soporte en la lista del Administrador del Sistema: quién escribió, de qué conjunto, cuándo,
//       el texto recortado, su estado y su prioridad. Si recibe `alAbrir`, toda la tarjeta es un botón que abre el detalle.
// ¿Para qué? Es la fila de `SoporteTecnico.tsx` de la web. El administrador recorre la lista y entra solo a la que le toca atender.
// ¿Impacto? El estado y la prioridad llevan color, ícono (el estado) y palabra: el color no es la única señal. La foto se dibuja
//           con `urlDeArchivo()`, que rechaza rutas no seguras. Toda la tarjeta se lee como un solo elemento para el lector de pantalla.
export function TarjetaSoporte({
  item,
  alAbrir,
}: {
  item: SoporteItem;
  alAbrir?: (item: SoporteItem) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const foto = urlDeArchivo(item.url_imagen);
  const estado = t(`solicitudes.estado.${item.estado}`, { defaultValue: item.estado });
  const prioridad = t(`solicitudes.prioridad.${item.prioridad}`, {
    defaultValue: item.prioridad,
  });
  const conjunto = item.nombre_conjunto ?? t("solicitudes.sinConjunto");
  const autor = t("solicitudes.deAutor", { nombre: item.nombre_autor });

  const contenido = (
    <>
      <View style={styles.cabecera}>
        <Chip
          icono={ICONO_DEL_ESTADO[item.estado]}
          texto={estado}
          tono={tonoDeEstadoSoporte(item.estado)}
        />
        <Chip icono={ICONO_PRIORIDAD} texto={prioridad} tono={tonoDePrioridad(item.prioridad)} />
        <Text style={[styles.fecha, { color: theme.textMuted }]}>
          {formatearFecha(item.created_at)}
        </Text>
      </View>
      <Text style={{ color: theme.text, fontWeight: "700" }}>{autor}</Text>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>{conjunto}</Text>
      <Text numberOfLines={3} style={{ color: theme.text, fontSize: 15 }}>
        {item.texto}
      </Text>
      {!!foto && (
        <Image
          accessibilityElementsHidden
          source={{ uri: foto }}
          style={[styles.foto, { backgroundColor: theme.inset }]}
        />
      )}
    </>
  );

  const estilo = [
    styles.tarjeta,
    {
      backgroundColor: theme.card,
      borderColor: theme.border,
      borderLeftColor: bandaDePrioridad(item.prioridad, theme),
    },
  ];
  const etiquetaDeLectura = t("solicitudes.tarjeta", {
    autor,
    conjunto,
    estado,
    prioridad,
    fecha: formatearFecha(item.created_at),
    texto: item.texto,
  });

  return alAbrir ? (
    <Pressable
      accessibilityLabel={etiquetaDeLectura}
      accessibilityRole="button"
      onPress={() => alAbrir(item)}
      style={estilo}
    >
      {contenido}
    </Pressable>
  ) : (
    <View accessible accessibilityLabel={etiquetaDeLectura} style={estilo}>
      {contenido}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    borderLeftWidth: 5,
    borderRadius: 12,
    padding: 14,
    gap: 6,
    marginHorizontal: 16,
    marginTop: 10,
    minHeight: 44,
  },
  cabecera: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  fecha: { marginLeft: "auto", fontSize: 12 },
  foto: { width: 80, height: 80, borderRadius: 12 },
});
