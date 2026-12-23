import { Stack } from "expo-router";
import { useEffect } from "react";
import { BackHandler, Pressable, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react-native";

import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Salir de un formulario con algo cambiado («Cancelar», la flecha o el botón atrás del teléfono) pregunta antes de descartarlo
//       (issues #904 y #905). `salir` va en «Cancelar»; `elementos` se dibuja una vez y pone la flecha y la ventana.
// ¿Para qué? Que no se pierda lo escrito por un toque sin querer.
// ¿Impacto? Estas pantallas son pestañas ocultas y no una pila, así que `usePreventRemove` no se dispara: por eso se reemplaza la
//           flecha y se escucha el botón atrás. Tocar otra pestaña de la barra de abajo NO pregunta.
export function useSalirConCambios(cambiado: boolean, alSalir: () => void) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { pedirConfirmacion, ventana } = useConfirmar();

  function salir() {
    if (!cambiado) return alSalir();
    pedirConfirmacion({
      titulo: t("common.descartar.titulo"),
      mensaje: t("common.descartar.mensaje"),
      confirmar: t("common.descartar.si"),
      cancelar: t("common.descartar.no"),
      color: "rojo",
      alConfirmar: alSalir,
    });
  }

  useEffect(() => {
    const atras = BackHandler.addEventListener("hardwareBackPress", () => {
      salir();
      return true;
    });
    return () => atras.remove();
  });

  const elementos = (
    <>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable
              accessibilityLabel={t("common.back")}
              accessibilityRole="button"
              onPress={salir}
              style={styles.atras}
            >
              <ChevronLeft color={theme.text} size={22} />
            </Pressable>
          ),
        }}
      />
      {ventana}
    </>
  );

  return { salir, elementos };
}

const styles = StyleSheet.create({
  atras: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
