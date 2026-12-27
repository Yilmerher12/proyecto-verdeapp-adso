import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { enlaceDeSolicitud, SOLICITUD_ADMIN_EMAIL } from "@/admin-conjunto/solicitud";
import { Boton } from "@/components/Boton";
import { BotonesFijos } from "@/components/BotonesFijos";
import { CirculoIcono } from "@/components/CirculoIcono";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Check, Contact, Copy, FileText, Lock, type LucideIcon } from "lucide-react-native";

const DATOS = [
  "datoCorreo",
  "datoNombre",
  "datoTelefono",
  "datoConjunto",
  "datoDireccion",
] as const;

// ¿Qué? El contenido de «Solicitar otro conjunto»: por qué se verifica el cargo, tres pasos unidos por una línea (preparar los
//       documentos, enviar el correo con «Copiar» y recibir la confirmación) y el botón que abre la app de correo con el asunto ya escrito (issue #947).
//       Con `variante="registro"` es la misma pantalla para quien todavía no tiene cuenta, con los textos del registro de la web.
//       El botón va fijo al pie, fuera del desplazamiento: no tapa el final del texto y siempre está a la vista.
// ¿Para qué? Es `SolicitudAdminConjuntoInfo.tsx` (variante «otroConjunto») de la web, sección 3.2 del prototipo. No es un formulario:
//           los documentos viajan por correo y no se suben a VerdeApp.
// ¿Impacto? Si el teléfono no tiene una app de correo, `Linking.openURL` falla: se dice, y el correo se puede copiar para escribirlo
//           desde otra parte. «Copiar» avisa «Correo copiado» también a los lectores de pantalla.
export function SolicitudOtroConjunto({ variante }: { variante?: "registro" }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [copiado, setCopiado] = useState(false);
  const [sinCorreo, setSinCorreo] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  const k = "adminConjunto.otroConjunto";
  // ¿Qué? Los textos que cambian según quién pide: sin cuenta (`registro`) o con ella. Lo demás (documentos, privacidad y botones)
  //       se lee siempre de `k`, para corregirlo en un solo lugar.
  const propias = variante === "registro" ? "auth.register.adminRequest" : k;

  async function copiar() {
    await Clipboard.setStringAsync(SOLICITUD_ADMIN_EMAIL);
    setCopiado(true);
    AccessibilityInfo.announceForAccessibility(t("adminConjunto.otroConjunto.correoCopiado"));
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setCopiado(false), 1500);
  }

  async function escribir() {
    setSinCorreo(false);
    try {
      await Linking.openURL(enlaceDeSolicitud(t, propias));
    } catch {
      setSinCorreo(true);
    }
  }

  return (
    <>
      {/* ¿Impacto? Esta pantalla va sin la barra y su fondo es blanco (`BarraDePestanas`): sin este color las tarjetas no se ven. */}
      <ScrollView style={{ backgroundColor: theme.inset }} contentContainerStyle={styles.todo}>
        {variante === "registro" ? (
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t(`${propias}.titulo`)}
          </Text>
        ) : null}
        <Text style={{ color: theme.textMuted }}>{t(`${propias}.intro`)}</Text>

        <View>
          <Paso numero={1} titulo={t(`${k}.paso1Titulo`)}>
            <Documento
              icono={FileText}
              nombre={t(`${k}.doc1Nombre`)}
              detalle={t(`${k}.doc1Detalle`)}
            />
            <Documento
              icono={Contact}
              nombre={t(`${k}.doc2Nombre`)}
              detalle={t(`${k}.doc2Detalle`)}
            />
            <Text style={[styles.detalle, { color: theme.textMuted }]}>{t(`${k}.formato`)}</Text>
          </Paso>

          <Paso numero={2} titulo={t(`${k}.paso2Titulo`)}>
            <View style={[styles.correoFila, { backgroundColor: theme.inset }]}>
              <Text selectable style={[styles.correo, { color: theme.link }]}>
                {SOLICITUD_ADMIN_EMAIL}
              </Text>
              <Pressable
                accessibilityLabel={t(`${k}.copiarCorreo`)}
                accessibilityRole="button"
                onPress={() => void copiar()}
                style={[
                  styles.copiar,
                  { backgroundColor: theme.card, borderColor: theme.borderControl },
                ]}
              >
                {copiado ? (
                  <Check size={20} color={theme.link} />
                ) : (
                  <Copy size={20} color={theme.link} />
                )}
              </Pressable>
            </View>
            <Text style={{ color: theme.textMuted }}>{t(`${propias}.asunto`)}</Text>
            <View style={styles.datos}>
              {DATOS.map((dato) => (
                <Text
                  key={dato}
                  style={[styles.dato, { backgroundColor: theme.inset, color: theme.text }]}
                >
                  {t(`${dato === "datoCorreo" ? propias : k}.${dato}`)}
                </Text>
              ))}
            </View>
          </Paso>

          <Paso numero={3} titulo={t(`${propias}.paso3Titulo`)} ultimo>
            <Text style={{ color: theme.textMuted }}>{t(`${propias}.paso3Cuerpo`)}</Text>
          </Paso>
        </View>

        <View style={styles.privacidad}>
          <Lock size={16} color={theme.textMuted} />
          <Text style={[styles.detalle, styles.crece, { color: theme.textMuted }]}>
            {t(`${k}.privacidad`)}
          </Text>
        </View>
      </ScrollView>

      <BotonesFijos>
        <View style={styles.pie}>
          {sinCorreo ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {t(`${k}.sinAppDeCorreo`)}
            </Text>
          ) : null}
          <Boton etiqueta={t(`${k}.escribir`)} alPresionar={() => void escribir()} />
        </View>
      </BotonesFijos>
    </>
  );
}

// ¿Qué? Un paso de la línea: a la izquierda el número y la raya que lo une con el siguiente; a la derecha su tarjeta.
// ¿Impacto? El último paso (`ultimo`) no lleva raya ni espacio debajo.
function Paso({
  numero,
  titulo,
  ultimo = false,
  children,
}: {
  numero: number;
  titulo: string;
  ultimo?: boolean;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.paso}>
      <View style={styles.riel}>
        <View style={[styles.numero, { backgroundColor: theme.accent }]}>
          <Text style={[styles.textoNumero, { color: theme.onAccent }]}>{numero}</Text>
        </View>
        {ultimo ? null : <View style={[styles.raya, { backgroundColor: theme.accent }]} />}
      </View>
      <Tarjeta estilo={[styles.crece, !ultimo && styles.separada]}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {titulo}
        </Text>
        {children}
      </Tarjeta>
    </View>
  );
}

function Documento({
  icono,
  nombre,
  detalle,
}: {
  icono: LucideIcon;
  nombre: string;
  detalle: string;
}) {
  const theme = useTheme();
  return (
    <View style={styles.documento}>
      <CirculoIcono icono={icono} fondo={theme.inset} color={theme.link} />
      <View style={styles.crece}>
        <Text style={[styles.nombre, { color: theme.text }]}>{nombre}</Text>
        <Text style={[styles.detalle, { color: theme.textMuted }]}>{detalle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { padding: Espacios.l, gap: Espacios.l },
  pie: { flex: 1, gap: Espacios.s },
  crece: { flex: 1 },
  paso: { flexDirection: "row", gap: Espacios.m },
  riel: { width: 32, alignItems: "center" },
  numero: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  textoNumero: { fontSize: 15, fontWeight: "700" },
  raya: { flex: 1, width: 2, marginVertical: Espacios.xs, opacity: 0.35 },
  separada: { marginBottom: Espacios.m },
  titulo: { fontSize: 16, fontWeight: "700" },
  documento: { flexDirection: "row", gap: Espacios.m, alignItems: "center" },
  nombre: { fontWeight: "700" },
  detalle: { fontSize: 13 },
  correoFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.s,
    borderRadius: 12,
    padding: Espacios.s,
  },
  correo: { flex: 1, fontSize: 14, fontWeight: "600" },
  copiar: {
    minWidth: 44,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  datos: { flexDirection: "row", flexWrap: "wrap", gap: Espacios.s },
  dato: {
    borderRadius: Radios.pildora,
    overflow: "hidden",
    paddingHorizontal: Espacios.m,
    paddingVertical: Espacios.xs,
    fontSize: 13,
  },
  privacidad: { flexDirection: "row", gap: Espacios.s, paddingHorizontal: Espacios.xs },
});
