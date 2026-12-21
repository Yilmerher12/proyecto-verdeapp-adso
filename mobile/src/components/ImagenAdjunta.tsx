import { useState } from "react";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { textoDeProgreso } from "@/api/subida";
import { Boton } from "@/components/Boton";
import { HojaInferior } from "@/components/HojaInferior";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import type { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Campo «Imagen adjunta (opcional)»: sin imagen, un recuadro punteado con un «+» que se toca para adjuntar; con imagen, la miniatura a todo el
//       ancho con dos botones redondos en la esquina (lápiz para cambiar, papelera para quitar). «Adjuntar» y «Cambiar» abren una hoja inferior con
//       dos filas, «Tomar foto» y «Elegir de la galería». También muestra el progreso de la subida y, si falla, el motivo con «Reintentar».
// ¿Para qué? Es la parte visible de `ImagenAdjuntaField` de la web y la usan los cinco formularios con una imagen opcional (comunicados, novedades, puntos
//           de acopio, soporte y agenda). Antes era una miniatura de 72 px con dos enlaces de texto pegados (el de quitar, en rojo) que se tocaban sin querer;
//           al editar un comunicado o una novedad solo salía el texto «Imagen actual», sin la imagen (rediseño #847, sección 9.6, issue #862). La primera versión usaba botones
//           con relleno para todo y en el teléfono se veían como texto y pegados a los bordes; se cambió por el recuadro, las filas y los íconos. La lógica está en `useImagenAdjunta`.
// ¿Impacto? `actual` es la dirección de la imagen que el elemento ya tenía guardada (al editar): se ve igual que una imagen recién elegida, y «Quitar imagen»
//           avisa con `alQuitarActual` para que el formulario deje de enviarla. «Quitar imagen» no pide confirmación: no borra nada guardado hasta
//           enviar el formulario y se puede volver a adjuntar. La miniatura se arma con `urlDeArchivo` (solo direcciones propias de `/uploads/`) y se
//           toca para verla ampliada. Los botones de la esquina llevan nombre para los lectores de pantalla («Cambiar imagen» y «Quitar imagen»). El progreso y los errores se anuncian a los lectores de pantalla.
type Simbolo = SymbolViewProps["name"];

const SIMBOLOS: Record<"mas" | "camara" | "galeria" | "lapiz" | "papelera", Simbolo> = {
  mas: { ios: "plus", android: "add" },
  camara: { ios: "camera", android: "photo_camera" },
  galeria: { ios: "photo", android: "image" },
  lapiz: { ios: "pencil", android: "edit" },
  papelera: { ios: "trash", android: "delete" },
};

export function ImagenAdjunta({
  etiqueta,
  imagen,
  actual,
  alQuitarActual,
  etiquetaActual,
}: {
  etiqueta: string;
  imagen: ReturnType<typeof useImagenAdjunta>;
  actual?: string;
  alQuitarActual?: () => void;
  etiquetaActual?: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [eligiendo, setEligiendo] = useState(false);
  const ruta = imagen.url || actual || "";

  // ¿Qué? Cierra la hoja y, cuando ya terminó de bajar, abre la cámara o la galería.
  // ¿Para qué? En iPhone no se puede abrir el selector de fotos mientras otra ventana sigue en pantalla.
  function elegir(origen: "camara" | "galeria") {
    setEligiendo(false);
    setTimeout(() => void imagen.elegir(origen), Tiempos.hoja + 50);
  }

  function quitar() {
    imagen.limpiar();
    alQuitarActual?.();
  }

  const opciones = [
    { origen: "camara", simbolo: SIMBOLOS.camara, texto: t("profile.photo.takePhoto") },
    { origen: "galeria", simbolo: SIMBOLOS.galeria, texto: t("profile.photo.chooseFromGallery") },
  ] as const;

  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>

      {ruta ? (
        <View>
          <MiniaturaImagen
            etiqueta={imagen.url ? t("soporte.imagen.vistaPrevia") : etiquetaActual}
            estiloImagen={styles.foto}
            ruta={ruta}
          />
          <View style={styles.esquina}>
            {(
              [
                {
                  simbolo: SIMBOLOS.lapiz,
                  texto: t("soporte.imagen.cambiar"),
                  alPresionar: () => setEligiendo(true),
                },
                {
                  simbolo: SIMBOLOS.papelera,
                  texto: t("soporte.imagen.quitar"),
                  alPresionar: quitar,
                },
              ] as const
            ).map(({ simbolo, texto, alPresionar }) => (
              <Pressable
                key={texto}
                accessibilityLabel={texto}
                accessibilityRole="button"
                disabled={imagen.subiendo}
                hitSlop={Espacios.xs}
                onPress={alPresionar}
                style={[
                  styles.redondo,
                  { backgroundColor: theme.visorControl, opacity: imagen.subiendo ? 0.5 : 1 },
                ]}
              >
                <SymbolView name={simbolo} size={20} tintColor={theme.onVisor} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <Pressable
          accessibilityLabel={t("soporte.imagen.adjuntar")}
          accessibilityRole="button"
          disabled={imagen.subiendo}
          onPress={() => setEligiendo(true)}
          style={[
            styles.recuadro,
            { backgroundColor: theme.card, borderColor: theme.borderControl },
          ]}
        >
          {imagen.subiendo ? (
            <ActivityIndicator color={theme.textMuted} />
          ) : (
            <SymbolView name={SIMBOLOS.mas} size={28} tintColor={theme.textMuted} />
          )}
          <Text style={{ color: theme.textMuted }}>{t("soporte.imagen.adjuntar")}</Text>
        </Pressable>
      )}

      {imagen.subiendo && (
        <Text accessibilityRole="progressbar" style={{ color: theme.textMuted }}>
          {textoDeProgreso(imagen.progreso, t)}
        </Text>
      )}
      {!!imagen.error && (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {imagen.error}
        </Text>
      )}
      {imagen.fallo && (
        <Boton
          alPresionar={() => void imagen.reintentar()}
          etiqueta={t("estados.reintentar")}
          variante="secundario"
        />
      )}

      <HojaInferior
        alCerrar={() => setEligiendo(false)}
        estiloHoja={styles.hoja}
        visible={eligiendo}
      >
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("soporte.imagen.adjuntar")}
        </Text>
        {opciones.map(({ origen, simbolo, texto }, i) => (
          <Pressable
            key={origen}
            accessibilityRole="button"
            onPress={() => elegir(origen)}
            style={[
              styles.fila,
              i < opciones.length - 1 && {
                borderBottomWidth: Medidas.lineaFina,
                borderBottomColor: theme.border,
              },
            ]}
          >
            <SymbolView name={simbolo} size={24} tintColor={theme.text} />
            <Text style={[styles.textoFila, { color: theme.text }]}>{texto}</Text>
          </Pressable>
        ))}
      </HojaInferior>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: Espacios.s },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  recuadro: {
    height: 120,
    borderRadius: Radios.tarjeta,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: Espacios.xs,
  },
  foto: { width: "100%", aspectRatio: 16 / 9, borderRadius: Radios.tarjeta },
  esquina: {
    position: "absolute",
    top: Espacios.s,
    right: Espacios.s,
    flexDirection: "row",
    gap: Espacios.s,
  },
  redondo: {
    width: 40,
    height: 40,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
  },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  titulo: { fontSize: 17, fontWeight: "700", paddingBottom: Espacios.s },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: Medidas.alturaTactil,
    paddingVertical: Espacios.s,
  },
  textoFila: { fontSize: 16 },
});
