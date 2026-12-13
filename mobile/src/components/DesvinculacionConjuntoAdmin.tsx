import { useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Máximo de caracteres del motivo. Es `DESVINCULACION_MOTIVO_MAX_LENGTH` de la web y del backend (`be/app/schemas/desvinculacion.py`).
const MOTIVO_MAX = 1000;

// ¿Qué? «Tu rol como administrador»: el botón para pedir dejar de administrar ESTE conjunto, con un motivo opcional y una confirmación.
//       Si ya hay una solicitud pendiente, en lugar del botón sale un aviso «Solicitud de desvinculación pendiente».
// ¿Para qué? Es `DesvinculacionConjunto.tsx` de la web (RQF-016, HU-022). La solicitud llega al Administrador del Sistema, que la aprueba
//           o la rechaza; mientras tanto la persona sigue administrando el conjunto.
// ¿Impacto? Va al final de «Resumen», apartado y en rojo, porque no es una acción de todos los días. Siempre pide confirmación en una
//           ventana que explica qué pasa. Se envía con `POST …/solicitar-desvinculacion` (`motivo` o `null`). Si falla, el motivo sale en la
//           ventana y lo escrito se conserva; si sale bien, se cierra, se avisa a los lectores de pantalla y `alEnviada` vuelve a pedir
//           los conjuntos para que aparezca el aviso de pendiente.
export function DesvinculacionConjuntoAdmin({
  idConjunto,
  tieneSolicitudPendiente,
  alEnviada,
}: {
  idConjunto: string;
  tieneSolicitudPendiente: boolean;
  alEnviada: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.desvinculacion";
  const [abierta, setAbierta] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cerrar() {
    setAbierta(false);
    setError(null);
  }

  async function solicitar() {
    setEnviando(true);
    setError(null);
    try {
      await api.post(
        `/api/v1/conjunto-panel/mis-conjuntos/${idConjunto}/solicitar-desvinculacion`,
        { motivo: motivo.trim() || null },
      );
      setAbierta(false);
      setMotivo("");
      AccessibilityInfo.announceForAccessibility(t(`${k}.successMessage`));
      await alEnviada();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorDefault`), t));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={[styles.seccion, { borderTopColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.textMuted }]}>
        {t(`${k}.sectionTitle`)}
      </Text>

      {tieneSolicitudPendiente ? (
        <View style={[styles.pendiente, { backgroundColor: theme.warningSoft }]}>
          <SymbolView
            name={{ ios: "clock", android: "schedule" }}
            size={16}
            tintColor={theme.onWarningSoft}
          />
          <Text style={{ color: theme.onWarningSoft, fontWeight: "700", flexShrink: 1 }}>
            {t(`${k}.pendingBadge`)}
          </Text>
        </View>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={() => setAbierta(true)}
            style={[styles.boton, { borderColor: theme.error, borderWidth: 1 }]}
          >
            <SymbolView
              name={{ ios: "person.badge.minus", android: "person_remove" }}
              size={18}
              tintColor={theme.error}
            />
            <Text style={[styles.textoBoton, { color: theme.error }]}>
              {t(`${k}.solicitarButton`)}
            </Text>
          </Pressable>
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.clarification`)}</Text>
        </>
      )}

      <Modal
        transparent
        animationType="fade"
        visible={abierta}
        onRequestClose={() => {
          if (!enviando) cerrar();
        }}
      >
        <KeyboardAvoidingView
          accessibilityViewIsModal
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.fondo}
        >
          <ScrollView contentContainerStyle={styles.centrado} keyboardShouldPersistTaps="handled">
            <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
              <Text
                accessibilityRole="header"
                style={[styles.tituloVentana, { color: theme.text }]}
              >
                {t(`${k}.solicitarButton`)}
              </Text>
              <Text style={{ color: theme.text }}>{t(`${k}.clarification`)}</Text>
              <CampoDeTexto
                alCambiar={(texto) => {
                  setMotivo(texto);
                  setError(null);
                }}
                ayuda={t("common.charCount", { actual: motivo.length, max: MOTIVO_MAX })}
                editable={!enviando}
                etiqueta={t(`${k}.motivoLabel`)}
                maxLength={MOTIVO_MAX}
                multiline
                numberOfLines={3}
                placeholder={t(`${k}.motivoPlaceholder`)}
                valor={motivo}
              />
              {error ? (
                <Text accessibilityRole="alert" style={{ color: theme.error }}>
                  {error}
                </Text>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: enviando, busy: enviando }}
                disabled={enviando}
                onPress={() => void solicitar()}
                style={[
                  styles.boton,
                  { backgroundColor: theme.error, opacity: enviando ? 0.5 : 1 },
                ]}
              >
                {enviando ? (
                  <ActivityIndicator color={theme.onAccent} />
                ) : (
                  <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
                    {t(`${k}.submit`)}
                  </Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={enviando}
                onPress={cerrar}
                style={[
                  styles.boton,
                  {
                    backgroundColor: theme.inset,
                    borderColor: theme.borderControl,
                    borderWidth: 1,
                    opacity: enviando ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={[styles.textoBoton, { color: theme.text }]}>{t("common.cancel")}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { borderTopWidth: 1, paddingTop: 14, gap: 8, marginTop: 8 },
  titulo: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  pendiente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  boton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 8,
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 15, fontWeight: "700" },
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
  centrado: { flexGrow: 1, justifyContent: "center", padding: 24 },
  ventana: { borderRadius: 16, padding: 20, gap: 12 },
  tituloVentana: { fontSize: 18, fontWeight: "700" },
});
