import { useEffect, useRef, useState, type ReactNode } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useTranslation } from "react-i18next";

import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import type { components } from "@/api/esquema-api";
import {
  ENLACE_LINEA_UAESP,
  LINEA_UAESP,
  enlaceDeCorreo,
  enlaceDeLlamada,
  enlaceDeMapas,
} from "@/directorio/enlaces";
import { Boton } from "@/components/Boton";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { Check, Copy, Navigation } from "lucide-react-native";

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

// ¿Qué? La ficha de un punto de acopio en tres tarjetas: foto (si tiene) y nombre; dirección y localidad; y el contacto.
// ¿Para qué? Es `FichaPuntoAcopio.tsx` de la web, pero en el teléfono va en una pantalla aparte (prototipo del Residente,
//           sección 6.2). El Residente y el Reciclador la ven igual; el Administrador del Sistema la reutiliza en #803.
// ¿Impacto? Sin teléfono dice «Sin teléfono publicado» y ofrece la línea general de la UAESP, aclarando que no es la del punto.
//           La foto solo se dibuja si la ruta pasa `urlDeArchivo`. Los botones miden 44 px. Esta versión es la de lectura: la
//           variante de gestión (`gestion`, issue #803) la usa el Administrador del Sistema: si falta el teléfono dice «Sin teléfono»
//           (sin ofrecer la línea de la UAESP, que es para quien busca un punto) y si falta el encargado dice «Sin encargado».
//           La gestión tampoco lleva «Cómo llegar» ni «Copiar dirección» (la dirección se puede seleccionar) y recibe en `estado` la
//           etiqueta Activo o De baja, que va bajo el nombre (issue #898).
export function FichaPuntoAcopio({
  punto,
  gestion = false,
  estado,
}: {
  punto: PuntoFicha;
  gestion?: boolean;
  estado?: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "directorio.ficha";
  const [copiada, setCopiada] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      <Tarjeta>
        <MiniaturaImagen
          estiloImagen={styles.foto}
          etiqueta={t(`${k}.photoAlt`, { nombre: punto.nombre })}
          ruta={punto.url_foto}
        />
        <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
          {punto.nombre}
        </Text>
        {estado}
      </Tarjeta>

      <Tarjeta>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t(`${k}.location`)}
        </Text>
        <View style={styles.filaDireccion}>
          <View style={styles.textos}>
            <Text selectable style={[styles.valor, { color: theme.text }]}>
              {punto.direccion}
            </Text>
            <Text style={{ color: theme.textMuted }}>{punto.nombre_localidad}</Text>
          </View>
          {gestion ? null : (
            <Pressable
              accessibilityLabel={t("directorio.copyAddress")}
              accessibilityRole="button"
              onPress={() => void copiarDireccion()}
              style={styles.copiar}
            >
              {copiada ? (
                <Check size={22} color={theme.link} />
              ) : (
                <Copy size={22} color={theme.link} />
              )}
            </Pressable>
          )}
        </View>
        {gestion ? null : (
          <>
            {/* ¿Qué? A la vista basta el ícono que cambia a ✓; este texto oculto es para el lector de pantalla, que no lo anuncia solo. */}
            <Text accessibilityLiveRegion="polite" style={styles.oculto}>
              {copiada ? t(`${k}.addressCopied`) : ""}
            </Text>
            <Boton
              accesibilidad={t(`${k}.howToGetThereAria`, { nombre: punto.nombre })}
              alPresionar={() =>
                void Linking.openURL(enlaceDeMapas(punto.direccion, punto.nombre_localidad))
              }
              etiqueta={t(`${k}.howToGetThere`)}
              icono={Navigation}
            />
          </>
        )}
      </Tarjeta>

      <Tarjeta>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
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
      </Tarjeta>
    </View>
  );
}

const styles = StyleSheet.create({
  ficha: { gap: 12 },
  foto: { aspectRatio: 16 / 9 },
  nombre: { fontSize: 22, fontWeight: "700" },
  titulo: { fontSize: 15, fontWeight: "700" },
  valor: { fontSize: 16, fontWeight: "500" },
  menor: { fontSize: 12 },
  enlace: { minHeight: 44, justifyContent: "center" },
  filaDireccion: { flexDirection: "row", alignItems: "center", gap: 8 },
  textos: { flex: 1 },
  copiar: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  oculto: { position: "absolute", width: 1, height: 1, opacity: 0 },
});
