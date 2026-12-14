import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { urlDeArchivo } from "@/api/archivos";
import type { components } from "@/api/esquema-api";
import {
  ENLACE_LINEA_UAESP,
  LINEA_UAESP,
  enlaceDeCorreo,
  enlaceDeLlamada,
  enlaceDeMapas,
} from "@/directorio/enlaces";
import { useTheme } from "@/hooks/use-theme";

export type PuntoFicha = Pick<
  components["schemas"]["PuntoAcopioDirectorioResponse"],
  | "id_punto_acopio"
  | "nombre"
  | "direccion"
  | "nombre_localidad"
  | "telefono_contacto"
  | "nombre_encargado"
  | "url_foto"
  | "correo_contacto"
>;

// ¿Qué? La ficha de un punto de acopio: foto (si tiene), dirección con «Cómo llegar» y «Copiar dirección», y el contacto.
// ¿Para qué? Es `FichaPuntoAcopio.tsx` de la web, pero en el teléfono va en una pantalla aparte (prototipo del Residente,
//           sección 6.2). El Residente y el Reciclador la ven igual; el Administrador del Sistema la reutiliza en #803.
// ¿Impacto? Sin teléfono dice «Sin teléfono publicado» y ofrece la línea general de la UAESP, aclarando que no es la del punto.
//           La foto solo se dibuja si la ruta pasa `urlDeArchivo`. Los botones miden 44 px. Esta versión es la de lectura: la
//           variante de gestión (`gestion`, issue #803) la usa el Administrador del Sistema: si falta el teléfono dice «Sin teléfono»
//           (sin ofrecer la línea de la UAESP, que es para quien busca un punto) y si falta el encargado dice «Sin encargado».
export function FichaPuntoAcopio({
  punto,
  gestion = false,
}: {
  punto: PuntoFicha;
  gestion?: boolean;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "directorio.ficha";
  const [copiada, setCopiada] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const foto = urlDeArchivo(punto.url_foto);
  const llamada = enlaceDeLlamada(punto.telefono_contacto);
  const correo = enlaceDeCorreo(punto.correo_contacto);

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  async function copiarDireccion() {
    await Clipboard.setStringAsync(punto.direccion);
    setCopiada(true);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setCopiada(false), 2000);
  }

  return (
    <View accessibilityLabel={t(`${k}.ariaLabel`, { nombre: punto.nombre })} style={styles.ficha}>
      {foto ? (
        <Image
          accessibilityLabel={t(`${k}.photoAlt`, { nombre: punto.nombre })}
          contentFit="cover"
          source={{ uri: foto }}
          style={[styles.foto, { backgroundColor: theme.inset }]}
        />
      ) : null}

      <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
        {punto.nombre}
      </Text>

      <View style={styles.bloque}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.textMuted }]}>
          {t(`${k}.location`)}
        </Text>
        <Text selectable style={[styles.valor, { color: theme.text }]}>
          {punto.direccion}
        </Text>
        <Text style={{ color: theme.textMuted }}>{punto.nombre_localidad}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(`${k}.howToGetThereAria`, { nombre: punto.nombre })}
          onPress={() =>
            void Linking.openURL(enlaceDeMapas(punto.direccion, punto.nombre_localidad))
          }
          style={[styles.boton, { backgroundColor: theme.accent }]}
        >
          <SymbolView
            name={{ ios: "location.fill", android: "navigation" }}
            size={18}
            tintColor={theme.onAccent}
          />
          <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
            {t(`${k}.howToGetThere`)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void copiarDireccion()}
          style={[styles.boton, { borderColor: theme.borderControl, borderWidth: 1 }]}
        >
          <SymbolView
            name={
              copiada
                ? { ios: "checkmark", android: "check" }
                : { ios: "doc.on.doc", android: "content_copy" }
            }
            size={18}
            tintColor={theme.link}
          />
          <Text style={[styles.textoBoton, { color: theme.link }]}>
            {copiada ? t(`${k}.addressCopied`) : t("directorio.copyAddress")}
          </Text>
        </Pressable>
        {/* ¿Qué? Aviso de que ya se copió, para quien usa lector de pantalla (el texto del botón cambia pero no se anuncia solo). */}
        <Text accessibilityLiveRegion="polite" style={styles.oculto}>
          {copiada ? t(`${k}.addressCopied`) : ""}
        </Text>
      </View>

      <View style={styles.bloque}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.textMuted }]}>
          {t(`${k}.contact`)}
        </Text>

        <Text style={{ color: theme.textMuted }}>{t(`${k}.phone`)}</Text>
        {llamada ? (
          <Pressable
            accessibilityRole="link"
            onPress={() => void Linking.openURL(llamada)}
            style={styles.enlace}
          >
            <Text style={[styles.valor, { color: theme.link }]}>{punto.telefono_contacto}</Text>
          </Pressable>
        ) : gestion ? (
          <Text style={[styles.valor, { color: theme.text }]}>{t("puntosAdmin.sinTelefono")}</Text>
        ) : (
          <View>
            <Text style={[styles.valor, { color: theme.text }]}>{t(`${k}.noPhonePublished`)}</Text>
            <Text style={[styles.menor, { color: theme.textMuted }]}>{t(`${k}.uaespLine`)}</Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(ENLACE_LINEA_UAESP)}
              style={styles.enlace}
            >
              <Text style={[styles.valor, { color: theme.link }]}>{LINEA_UAESP}</Text>
            </Pressable>
          </View>
        )}

        {correo ? (
          <>
            <Text style={{ color: theme.textMuted }}>{t(`${k}.email`)}</Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(correo)}
              style={styles.enlace}
            >
              <Text style={[styles.valor, { color: theme.link }]}>{punto.correo_contacto}</Text>
            </Pressable>
            <Text style={[styles.menor, { color: theme.textMuted }]}>{t(`${k}.emailNote`)}</Text>
          </>
        ) : null}

        <Text style={{ color: theme.textMuted }}>{t(`${k}.manager`)}</Text>
        <Text selectable style={[styles.valor, { color: theme.text }]}>
          {punto.nombre_encargado ||
            t(gestion ? "puntosAdmin.sinEncargado" : `${k}.managerOrganization`)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ficha: { gap: 20 },
  foto: { width: "100%", aspectRatio: 16 / 9, borderRadius: 12 },
  nombre: { fontSize: 22, fontWeight: "700" },
  bloque: { gap: 6 },
  titulo: { fontSize: 12, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  valor: { fontSize: 16, fontWeight: "500" },
  menor: { fontSize: 12 },
  enlace: { minHeight: 44, justifyContent: "center" },
  boton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 48,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginTop: 6,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
  oculto: { position: "absolute", width: 1, height: 1, opacity: 0 },
});
