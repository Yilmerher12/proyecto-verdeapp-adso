import * as Clipboard from "expo-clipboard";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { enlaceDeSolicitud, SOLICITUD_ADMIN_EMAIL } from "@/admin-conjunto/solicitud";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El contenido de «Solicitar otro conjunto»: por qué se verifica el cargo, los dos pasos (enviar el correo con los documentos;
//       recibir la confirmación), el correo con «Copiar» y el botón que abre la app de correo con el asunto ya escrito.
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
    <View style={styles.todo}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t(`${k}.titulo`)}
      </Text>
      <Text style={{ color: theme.textMuted }}>{t(`${k}.intro`)}</Text>

      <Paso numero={1} titulo={t(`${k}.paso1Titulo`)}>
        <Text style={{ color: theme.textMuted }}>{t(`${k}.paso1Enviar`)}</Text>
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
            <SymbolView
              name={
                copiado
                  ? { ios: "checkmark", android: "check" }
                  : { ios: "doc.on.doc", android: "content_copy" }
              }
              size={20}
              tintColor={theme.link}
            />
          </Pressable>
        </View>
        <Text style={{ color: theme.textMuted }}>{t(`${k}.paso1Campos`)}</Text>
        <Documento icono={{ ios: "doc.text", android: "description" }} texto={t(`${k}.doc1`)} />
        <Documento
          icono={{ ios: "person.text.rectangle", android: "badge" }}
          texto={t(`${k}.doc2`)}
        />
      </Paso>

      <Paso numero={2} titulo={t(`${k}.paso2Titulo`)}>
        <Text style={{ color: theme.textMuted }}>{t(`${k}.paso2Cuerpo`)}</Text>
      </Paso>

      {sinCorreo ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {t(`${k}.sinAppDeCorreo`)}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={() => void escribir()}
        style={[styles.boton, { backgroundColor: theme.accent }]}
      >
        <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t(`${k}.escribir`)}</Text>
      </Pressable>
    </View>
  );
}

function Paso({
  numero,
  titulo,
  children,
}: {
  numero: number;
  titulo: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.paso}>
      <View style={[styles.numero, { backgroundColor: theme.accent }]}>
        <Text style={{ color: theme.onAccent, fontWeight: "700", fontSize: 13 }}>{numero}</Text>
      </View>
      <View style={styles.pasoContenido}>
        <Text accessibilityRole="header" style={{ color: theme.text, fontWeight: "700" }}>
          {titulo}
        </Text>
        {children}
      </View>
    </View>
  );
}

function Documento({ icono, texto }: { icono: { ios: string; android: string }; texto: string }) {
  const theme = useTheme();
  return (
    <View style={styles.documento}>
      <SymbolView name={icono as never} size={18} tintColor={theme.link} />
      <Text style={{ color: theme.textMuted, flex: 1 }}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { gap: 14 },
  titulo: { fontSize: 20, fontWeight: "700" },
  paso: { flexDirection: "row", gap: 12 },
  numero: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  pasoContenido: { flex: 1, gap: 8 },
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
  boton: { minHeight: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
