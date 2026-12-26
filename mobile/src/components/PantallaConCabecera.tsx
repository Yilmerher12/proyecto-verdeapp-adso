import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react-native";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una pantalla sin sesión con cabecera verde (flecha de volver, título y frase) y, debajo, una hoja con esquinas redondas
//       que llega hasta el final con todo el contenido.
// ¿Para qué? Que nada quede suelto sobre el fondo y que se vea de qué app es sin repetir el logo de la bienvenida.
// ¿Impacto? La ruta que la use va sin barra del sistema (`headerShown: false`) y con `statusBarStyle: "light"`. Con el teclado
//           abierto la cabecera se encoge (sin la frase) para dejar sitio al formulario. La pantalla no lleva <Pantalla>: el
//           teclado lo acomoda <ScrollDeFormulario>.
export function PantallaConCabecera({
  titulo,
  frase,
  avance,
  children,
}: {
  titulo: string;
  frase?: string;
  // La barra de avance del registro: va sobre el título y se ve también con el teclado abierto.
  avance?: ReactNode;
  children: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const margenes = useSafeAreaInsets();
  const conTeclado = useKeyboardState((estado) => estado.isVisible);

  return (
    <ScrollDeFormulario
      contentContainerStyle={styles.todo}
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: theme.cabecera }}
    >
      <View
        style={[
          styles.cabecera,
          { paddingTop: margenes.top, paddingBottom: conTeclado ? Espacios.l : Espacios.xl },
        ]}
      >
        <Pressable
          accessibilityLabel={t("common.back")}
          accessibilityRole="button"
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/bienvenida"))}
          style={styles.atras}
        >
          <ChevronLeft color={theme.onCabecera} size={26} />
        </Pressable>
        {avance}
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.onCabecera }]}>
          {titulo}
        </Text>
        {conTeclado || !frase ? null : (
          <Text style={{ color: theme.onCabeceraSuave }}>{frase}</Text>
        )}
      </View>
      <View
        style={[
          styles.hoja,
          { backgroundColor: theme.card, paddingBottom: margenes.bottom + Espacios.l },
        ]}
      >
        {children}
      </View>
    </ScrollDeFormulario>
  );
}

const styles = StyleSheet.create({
  todo: { flexGrow: 1 },
  cabecera: { paddingHorizontal: Espacios.xl, gap: Espacios.s },
  atras: { width: 44, height: 44, justifyContent: "center", marginLeft: -Espacios.s },
  titulo: { fontSize: 28, fontWeight: "700" },
  hoja: {
    flexGrow: 1,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: Espacios.xl,
    gap: Espacios.m,
  },
});
