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
import { Tarjeta } from "@/components/Tarjeta";
import { Medidas } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { Check, Contact, Copy, FileText, type LucideIcon } from "lucide-react-native";

// ¿Qué? El contenido de «Solicitar otro conjunto»: por qué se verifica el cargo, tres tarjetas («Qué necesitas», «A dónde escribir»
//       con el correo y «Copiar», y «Después») y el botón que abre la app de correo con el asunto ya escrito (issue #947).
//       El botón va fijo al pie, fuera del desplazamiento: no tapa el final del texto y siempre está a la vista.
// ¿Para qué? Es `SolicitudAdminConjuntoInfo.tsx` (variante «otroConjunto») de la web, sección 3.2 del prototipo. No es un formulario:
//           los documentos viajan por correo y no se suben a VerdeApp.
// ¿Impacto? Si el teléfono no tiene una app de correo, `Linking.openURL` falla: se dice, y el correo se puede copiar para escribirlo
//           desde otra parte. «Copiar» avisa «Correo copiado» también a los lectores de pantalla.
export function SolicitudOtroConjunto() {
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
      await Linking.openURL(enlaceDeSolicitud(t));
    } catch {
      setSinCorreo(true);
    }
  }

  const k = "adminConjunto.otroConjunto";

  return (
    <>
      {/* ¿Impacto? Esta pantalla va sin la barra y su fondo es blanco (`BarraDePestanas`): sin este color las tarjetas no se ven. */}
      <ScrollView style={{ backgroundColor: theme.inset }} contentContainerStyle={styles.todo}>
        <Text style={{ color: theme.textMuted }}>{t(`${k}.intro`)}</Text>

        <Seccion titulo={t(`${k}.necesitasTitulo`)}>
          <Text style={{ color: theme.textMuted }}>{t(`${k}.necesitasIntro`)}</Text>
          <Documento icono={FileText} texto={t(`${k}.doc1`)} />
          <Documento icono={Contact} texto={t(`${k}.doc2`)} />
          <Text
            style={[styles.privacidad, { color: theme.textMuted, borderTopColor: theme.border }]}
          >
            {t(`${k}.privacidad`)}
          </Text>
        </Seccion>

        <Seccion titulo={t(`${k}.escribirTitulo`)}>
          <View style={styles.correoFila}>
            <Text selectable style={[styles.correo, { color: theme.link }]}>
              {SOLICITUD_ADMIN_EMAIL}
            </Text>
            <Pressable
              accessibilityLabel={t(`${k}.copiarCorreo`)}
              accessibilityRole="button"
              onPress={() => void copiar()}
              style={[styles.copiar, { borderColor: theme.borderControl }]}
            >
              {copiado ? (
                <Check size={20} color={theme.link} />
              ) : (
                <Copy size={20} color={theme.link} />
              )}
            </Pressable>
          </View>
          <Text style={{ color: theme.textMuted }}>{t(`${k}.asunto`)}</Text>
          <Text style={{ color: theme.textMuted }}>{t(`${k}.datos`)}</Text>
        </Seccion>

        <Seccion titulo={t(`${k}.despuesTitulo`)}>
          <Text style={{ color: theme.textMuted }}>{t(`${k}.despuesCuerpo`)}</Text>
        </Seccion>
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

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <Tarjeta>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {titulo}
      </Text>
      {children}
    </Tarjeta>
  );
}

function Documento({ icono: Icono, texto }: { icono: LucideIcon; texto: string }) {
  const theme = useTheme();
  return (
    <View style={styles.documento}>
      <Icono size={18} color={theme.link} />
      <Text style={{ color: theme.textMuted, flex: 1 }}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { padding: 16, gap: 14 },
  pie: { flex: 1, gap: 8 },
  titulo: { fontSize: 16, fontWeight: "700" },
  privacidad: { fontSize: 13, borderTopWidth: Medidas.lineaFina, paddingTop: 8 },
  correoFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  correo: { flex: 1, fontSize: 16, fontWeight: "600" },
  copiar: {
    minWidth: 44,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  documento: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
});
