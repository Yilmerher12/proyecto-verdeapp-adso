import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { MOTIVO_MAX_LENGTH } from "@/admin-sistema/reglas";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EvitarTeclado } from "@/components/EvitarTeclado";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La ventana «¿Desactivar esta cuenta?» o «¿Activar esta cuenta?»: dice a quién afecta, explica qué pasa y, al desactivar, deja
//       escribir un motivo opcional de hasta 200 caracteres.
// ¿Para qué? Es el `ConfirmModal` del panel de usuarios de la web. Activar o desactivar cambia si una persona puede entrar a la app, así
//           que siempre se confirma. Si el servidor rechaza el cambio, el motivo sale aquí y la ventana no se cierra: el mismo botón
//           deja reintentar sin perder lo escrito.
// ¿Impacto? `accion` en `null` = ventana cerrada. Mientras se envía, los dos botones se apagan para no enviar dos veces. El motivo se
//           borra al cerrar la ventana. Los botones miden 48 px.
export function ConfirmarCuenta({
  accion,
  correo,
  enviando,
  error,
  alCancelar,
  alConfirmar,
}: {
  accion: "desactivar" | "activar" | null;
  correo: string;
  enviando: boolean;
  error: string | null;
  alCancelar: () => void;
  alConfirmar: (motivo: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [motivo, setMotivo] = useState("");
  const desactivando = accion === "desactivar";

  function cancelar() {
    setMotivo("");
    alCancelar();
  }

  return (
    <Modal transparent animationType="fade" visible={accion !== null} onRequestClose={cancelar}>
      <EvitarTeclado>
        <View accessibilityViewIsModal style={styles.fondo}>
          <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
            <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
              {t(
                `adminSistema.ficha.confirmar.${desactivando ? "tituloDesactivar" : "tituloActivar"}`,
              )}
            </Text>
            <Text style={{ color: theme.text }}>
              {t(
                `adminSistema.ficha.confirmar.${desactivando ? "cuerpoDesactivar" : "cuerpoActivar"}`,
                {
                  correo,
                },
              )}
            </Text>
            {desactivando ? (
              <CampoDeTexto
                etiqueta={t("adminSistema.ficha.confirmar.motivo")}
                maxLength={MOTIVO_MAX_LENGTH}
                alCambiar={setMotivo}
                placeholder={t("adminSistema.ficha.confirmar.motivoEjemplo")}
                valor={motivo}
              />
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: enviando }}
              disabled={enviando}
              onPress={() => alConfirmar(motivo)}
              style={[
                styles.boton,
                desactivando
                  ? {
                      backgroundColor: theme.errorSoft,
                      borderColor: theme.error,
                      borderWidth: 1,
                      opacity: enviando ? 0.5 : 1,
                    }
                  : { backgroundColor: theme.accent, opacity: enviando ? 0.5 : 1 },
              ]}
            >
              {enviando ? (
                <ActivityIndicator color={desactivando ? theme.error : theme.onAccent} />
              ) : (
                <Text
                  style={[
                    styles.textoBoton,
                    { color: desactivando ? theme.error : theme.onAccent },
                  ]}
                >
                  {error ? t("estados.reintentar") : t("adminSistema.ficha.confirmar.si")}
                </Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={enviando}
              onPress={cancelar}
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
