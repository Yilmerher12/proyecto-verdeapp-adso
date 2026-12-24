import type { ReactNode } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { EvitarTeclado } from "@/components/EvitarTeclado";
import { Boton } from "@/components/Boton";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La ventana de confirmación de «Solicitudes»: un título, una frase que explica qué va a pasar, un campo opcional (la respuesta,
//       el motivo del rechazo, las prioridades) y dos botones: el de confirmar y «Cancelar».
// ¿Para qué? Es el `ConfirmModal` de la web. Cada acción sobre una consulta o una desvinculación cambia algo que el autor ve, así que
//           siempre se confirma. Si el servidor rechaza, el motivo sale aquí y la ventana no se cierra: el mismo botón deja reintentar
//           sin perder lo escrito.
// ¿Impacto? `visible` en false = ventana cerrada. Mientras se envía, los dos botones se apagan para no enviar dos veces. El botón de
//           confirmar queda apagado si `confirmarDeshabilitado` (por ejemplo, un motivo obligatorio vacío). Los botones miden 48 px.
//           `peligro` pinta el botón en rojo.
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
            <View style={styles.botones}>
              <Boton
                alPresionar={alCancelar}
                deshabilitado={enviando}
                estilo={styles.boton}
                etiqueta={t("common.cancel")}
                variante="secundario"
              />
              <Boton
                alPresionar={alConfirmar}
                cargando={enviando}
                deshabilitado={confirmarDeshabilitado}
                estilo={styles.boton}
                etiqueta={error ? t("estados.reintentar") : textoConfirmar}
                variante={peligro ? "peligro" : "principal"}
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
  ventana: { borderRadius: 16, padding: 20, gap: 12 },
  titulo: { fontSize: 18, fontWeight: "700" },
  // En una fila; si un texto largo no cabe, el botón baja entero en vez de partir las palabras.
  botones: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  boton: { flexGrow: 1, paddingHorizontal: 12 },
});
