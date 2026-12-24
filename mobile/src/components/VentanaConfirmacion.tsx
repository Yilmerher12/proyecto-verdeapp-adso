import { useState, type ReactElement } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { Boton } from "@/components/Boton";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La ventana de confirmación de la app: sale en el centro, con el título (la pregunta), el mensaje (el efecto) y dos botones en la
//       misma fila: «Cancelar» (secundario) y el que confirma, un poco más ancho y con el nombre de la acción («Sí, cerrar sesión»).
// ¿Para qué? Reemplaza `Alert.alert`: la ventana del sistema pone sus propios botones azules y se ve distinta en Android y en iPhone.
//           Esta se ve igual en los dos y usa los colores y botones de VerdeApp (rediseño #847, sección 9.5, issue #861).
// ¿Impacto? El color del botón de confirmar sigue la regla del equipo «el rojo se usa una sola vez por acción»: `verde` cuando la acción
//           salió de un botón de peligro (ya se anunció en rojo) y `rojo` solo cuando salió de algo que no es un botón de peligro (un
//           enlace, un botón verde o gris, un menú «⋯») y quita algo. El botón de atrás de Android y un toque fuera de la ventana
//           equivalen a «Cancelar». Si la acción espera al servidor, quien la usa pasa `enviando` (se apagan los dos botones y no se puede
//           cerrar) y `error` (sale el motivo y el botón dice «Reintentar»). Un lector de pantalla lee el título y el mensaje, y no ve lo que hay detrás de la ventana.
export type ColorConfirmacion = "verde" | "rojo";

export type OpcionesConfirmacion = {
  titulo: string;
  mensaje?: string;
  // Texto del botón que confirma: nombra la acción, no un «Aceptar» suelto.
  confirmar: string;
  alConfirmar: () => void;
  color?: ColorConfirmacion;
  // Texto del botón que no hace nada; «Cancelar» si no se pasa.
  cancelar?: string;
};

export function VentanaConfirmacion({
  visible,
  titulo,
  mensaje,
  confirmar,
  color = "verde",
  cancelar,
  alConfirmar,
  alCancelar,
  enviando = false,
  error,
}: Omit<OpcionesConfirmacion, "alConfirmar"> & {
  enviando?: boolean;
  error?: string | null;
  visible: boolean;
  alConfirmar: () => void;
  alCancelar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Modal
      animationType="fade"
      onRequestClose={enviando ? () => {} : alCancelar}
      transparent
      visible={visible}
    >
      <View style={styles.contenedor}>
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={enviando ? undefined : alCancelar}
          style={[StyleSheet.absoluteFill, styles.fondo]}
        />
        <View
          accessibilityViewIsModal
          style={[styles.ventana, { backgroundColor: theme.card }]}
          testID="ventana-confirmacion"
        >
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {titulo}
          </Text>
          {mensaje ? (
            <Text style={[styles.mensaje, { color: theme.textMuted }]}>{mensaje}</Text>
          ) : null}
          {error ? (
            <Text accessibilityRole="alert" style={[styles.mensaje, { color: theme.error }]}>
              {error}
            </Text>
          ) : null}
          <View style={styles.botones}>
            <Boton
              alPresionar={alCancelar}
              deshabilitado={enviando}
              estilo={styles.cancelar}
              etiqueta={cancelar ?? t("common.cancel")}
              variante="secundario"
            />
            <Boton
              alPresionar={alConfirmar}
              cargando={enviando}
              estilo={styles.confirmar}
              etiqueta={error ? t("estados.reintentar") : confirmar}
              variante={color === "rojo" ? "peligro" : "principal"}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ¿Qué? La forma de pedir una confirmación desde una pantalla: devuelve `pedirConfirmacion(opciones)` y la `ventana` que hay que dibujar
//       en la pantalla (una vez, en cualquier lugar de su árbol).
// ¿Para qué? Que cada pantalla reemplace su `Alert.alert(...)` por una sola llamada, sin repetir el estado de abrir y cerrar.
// ¿Impacto? Confirmar cierra la ventana y después ejecuta `alConfirmar`; cancelar solo la cierra. Si se pide otra con la ventana
//           abierta, reemplaza a la anterior.
export function useConfirmar(): {
  pedirConfirmacion: (opciones: OpcionesConfirmacion) => void;
  ventana: ReactElement;
} {
  const [pedida, setPedida] = useState<OpcionesConfirmacion | null>(null);
  // ¿Qué? Se recuerda lo último que se mostró para que, mientras la ventana se desvanece al cerrarse, no se vacíe el texto.
  const [ultima, setUltima] = useState<OpcionesConfirmacion | null>(null);
  const mostrada = pedida ?? ultima;

  const ventana = (
    <VentanaConfirmacion
      alCancelar={() => setPedida(null)}
      alConfirmar={() => {
        setPedida(null);
        pedida?.alConfirmar();
      }}
      confirmar={mostrada?.confirmar ?? ""}
      color={mostrada?.color}
      cancelar={mostrada?.cancelar}
      mensaje={mostrada?.mensaje}
      titulo={mostrada?.titulo ?? ""}
      visible={pedida !== null}
    />
  );

  return {
    pedirConfirmacion: (opciones) => {
      setUltima(opciones);
      setPedida(opciones);
    },
    ventana,
  };
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, justifyContent: "center", paddingHorizontal: Espacios.l },
  fondo: { backgroundColor: "rgba(0,0,0,0.45)" },
  ventana: { borderRadius: 20, padding: 18, gap: Espacios.s },
  titulo: { fontSize: 17, fontWeight: "700" },
  mensaje: { fontSize: 14, lineHeight: 20 },
  botones: { flexDirection: "row", gap: Espacios.s, marginTop: Espacios.s },
  cancelar: { flex: 1, paddingHorizontal: Espacios.s },
  confirmar: { flex: 1.3, paddingHorizontal: Espacios.s },
});
