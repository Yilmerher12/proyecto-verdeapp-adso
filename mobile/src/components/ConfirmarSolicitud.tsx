import type { ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EvitarTeclado } from "@/components/EvitarTeclado";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La ventana de confirmación de «Solicitudes»: un título, una frase que explica qué va a pasar, un campo opcional (la respuesta,
//       el motivo del rechazo, las prioridades) y dos botones: el de confirmar y «Cancelar».
// ¿Para qué? Es el `ConfirmModal` de la web. Cada acción sobre una consulta o una desvinculación cambia algo que el autor ve, así que
//           siempre se confirma. Si el servidor rechaza, el motivo sale aquí y la ventana no se cierra: el mismo botón deja reintentar
//           sin perder lo escrito.
// ¿Impacto? `visible` en false = ventana cerrada. Mientras se envía, los dos botones se apagan para no enviar dos veces. El botón de
//           confirmar queda apagado si `confirmarDeshabilitado` (por ejemplo, un motivo obligatorio vacío). Los botones miden 48 px.
//           `peligro` pinta el botón en rojo (rechazar).
export function ConfirmarSolicitud({
  visible,
  titulo,
  mensaje,
  textoConfirmar,
  enviando,
  error,
  alCancelar,
  alConfirmar,
  confirmarDeshabilitado = false,
  peligro = false,
  children,
}: {
  visible: boolean;
  titulo: string;
  mensaje?: string;
  textoConfirmar: string;
  enviando: boolean;
  error: string | null;
  alCancelar: () => void;
  alConfirmar: () => void;
  confirmarDeshabilitado?: boolean;
  peligro?: boolean;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const apagado = enviando || confirmarDeshabilitado;
  const color = peligro ? theme.error : theme.onAccent;

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={alCancelar}>
      <EvitarTeclado>
        <View accessibilityViewIsModal style={styles.fondo}>
          <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {titulo}
            </Text>
            {mensaje ? <Text style={{ color: theme.text }}>{mensaje}</Text> : null}
            {children}
            {error ? (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: apagado, busy: enviando }}
              disabled={apagado}
              onPress={alConfirmar}
              style={[
                styles.boton,
                peligro
                  ? { backgroundColor: theme.errorSoft, borderColor: theme.error, borderWidth: 1 }
                  : { backgroundColor: theme.accent },
                { opacity: apagado ? 0.5 : 1 },
              ]}
            >
              {enviando ? (
                <ActivityIndicator color={color} />
              ) : (
                <Text style={[styles.textoBoton, { color }]}>
                  {error ? t("estados.reintentar") : textoConfirmar}
                </Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: enviando }}
              disabled={enviando}
              onPress={alCancelar}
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
        </View>
      </EvitarTeclado>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 },
  ventana: { borderRadius: 16, padding: 20, gap: 12 },
  titulo: { fontSize: 18, fontWeight: "700" },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
});
