import { useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { MOTIVO_MAX_LENGTH } from "@/admin-sistema/reglas";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EvitarTeclado } from "@/components/EvitarTeclado";
import { Boton } from "@/components/Boton";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La ventana «¿Desactivar esta cuenta?» o «¿Activar esta cuenta?»: dice a quién afecta, explica qué pasa y, al desactivar, deja
//       escribir un motivo opcional de hasta 200 caracteres.
// ¿Para qué? Es el `ConfirmModal` del panel de usuarios de la web. Activar o desactivar cambia si una persona puede entrar a la app, así
//           que siempre se confirma. Si el servidor rechaza el cambio, el motivo sale aquí y la ventana no se cierra: el mismo botón
//           deja reintentar sin perder lo escrito. Se ve como `VentanaConfirmacion` (botones en una fila). Desactivar confirma en
//           rojo porque sale de un botón gris y quita el acceso (regla de las ventanas, sección 9.5 de la investigación); activar, en verde.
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
          <View style={[styles.ventana, { backgroundColor: theme.card }]}>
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
            <View style={styles.botones}>
              <Boton
                alPresionar={cancelar}
                deshabilitado={enviando}
                estilo={styles.cancelar}
                etiqueta={t("common.cancel")}
                variante="secundario"
              />
              <Boton
                alPresionar={() => alConfirmar(motivo)}
                cargando={enviando}
                estilo={styles.confirmar}
                variante={desactivando ? "peligro" : "principal"}
                etiqueta={
                  error
                    ? t("estados.reintentar")
                    : t(`adminSistema.ficha.confirmar.${desactivando ? "desactivar" : "activar"}`)
                }
              />
            </View>
          </View>
        </View>
      </EvitarTeclado>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 },
  ventana: { borderRadius: 20, padding: 18, gap: 8 },
  titulo: { fontSize: 17, fontWeight: "700" },
  botones: { flexDirection: "row", gap: 8, marginTop: 8 },
  cancelar: { flex: 1 },
  confirmar: { flex: 1.3 },
});
