import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { textoDeProgreso } from "@/api/subida";
import { Boton } from "@/components/Boton";
import { HojaInferior } from "@/components/HojaInferior";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Radios } from "@/constants/theme";
import type { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Campo «Imagen adjunta (opcional)»: sin imagen, el botón «Adjuntar imagen»; con imagen, la miniatura a todo el ancho y, debajo, «Cambiar imagen»
//       y «Quitar imagen» lado a lado (los dos secundarios). «Adjuntar» y «Cambiar» abren una hoja inferior con «Tomar foto» y «Elegir de la galería».
//       También muestra el progreso de la subida y, si falla, el motivo con «Reintentar».
// ¿Para qué? Es la parte visible de `ImagenAdjuntaField` de la web y la usan los cinco formularios con una imagen opcional (comunicados, novedades, puntos
//           de acopio, soporte y agenda). Antes era una miniatura de 72 px con dos enlaces de texto pegados (el de quitar, en rojo) que se tocaban sin querer;
//           al editar un comunicado o una novedad solo salía el texto «Imagen actual», sin la imagen (rediseño #847, sección 9.6, issue #862). La lógica está en `useImagenAdjunta`.
// ¿Impacto? `actual` es la dirección de la imagen que el elemento ya tenía guardada (al editar): se ve igual que una imagen recién elegida, y «Quitar imagen»
//           avisa con `alQuitarActual` para que el formulario deje de enviarla. «Quitar imagen» no pide confirmación: no borra nada guardado hasta
//           enviar el formulario y se puede volver a adjuntar. La miniatura se arma con `urlDeArchivo` (solo direcciones propias de `/uploads/`) y se
//           toca para verla ampliada. El progreso y los errores se anuncian a los lectores de pantalla.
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

  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>

      {ruta ? (
        <>
          <MiniaturaImagen
            etiqueta={imagen.url ? t("soporte.imagen.vistaPrevia") : etiquetaActual}
            estiloImagen={styles.foto}
            ruta={ruta}
          />
          <View style={styles.botones}>
            <Boton
              alPresionar={() => setEligiendo(true)}
              deshabilitado={imagen.subiendo}
              estilo={styles.boton}
              etiqueta={t("soporte.imagen.cambiar")}
              variante="secundario"
            />
            <Boton
              alPresionar={quitar}
              deshabilitado={imagen.subiendo}
              estilo={styles.boton}
              etiqueta={t("soporte.imagen.quitar")}
              variante="secundario"
            />
          </View>
        </>
      ) : (
        <Boton
          accesibilidad={t("soporte.imagen.adjuntar")}
          alPresionar={() => setEligiendo(true)}
          cargando={imagen.subiendo}
          etiqueta={t("soporte.imagen.adjuntar")}
          variante="secundario"
        />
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
        <View style={styles.opciones}>
          <Boton
            alPresionar={() => elegir("camara")}
            etiqueta={t("profile.photo.takePhoto")}
            variante="secundario"
          />
          <Boton
            alPresionar={() => elegir("galeria")}
            etiqueta={t("profile.photo.chooseFromGallery")}
            variante="secundario"
          />
        </View>
      </HojaInferior>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: Espacios.s },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  foto: { width: "100%", aspectRatio: 16 / 9, borderRadius: Radios.tarjeta },
  botones: { flexDirection: "row", gap: Espacios.s },
  boton: { flex: 1 },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  titulo: { fontSize: 17, fontWeight: "700", paddingBottom: Espacios.s },
  opciones: { gap: Espacios.s },
});
