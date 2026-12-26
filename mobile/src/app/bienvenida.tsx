import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View, ScrollView, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { useTranslation } from "react-i18next";

import { abrirDocumentoLegal } from "@/api/documentos-legales";
import { Boton } from "@/components/Boton";
import { LogoVerdeApp } from "@/components/LogoVerdeApp";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla de bienvenida: la primera que ve quien no tiene sesión. Logo, nombre, frase, dos botones y los enlaces legales.
// ¿Para qué? Registrarse es una de las dos entradas principales (Residente y Reciclador se registran solos), igual que la portada
//           de la web con «Unirse» y «Ya tengo cuenta». Rediseño #847, sección 4, issue #876.
// ¿Impacto? Solo se ve sin sesión (guarda en _layout.tsx). «Unirme» abre /registro y «Ya tengo una cuenta» abre /login. Los
//           términos y la privacidad se abren en el navegador del teléfono con abrirDocumentoLegal. Quien ya tiene la sesión
//           guardada no pasa por aquí.
export default function Bienvenida() {
  const theme = useTheme();
  const margenes = useSafeAreaInsets();
  const { height: alto } = useWindowDimensions();
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <ScrollView
      bounces={false}
      contentContainerStyle={styles.pantalla}
      style={{ backgroundColor: theme.card }}
    >
      <View style={[styles.arriba, { height: Math.max(alto * 0.4, 260) }]}>
        <Svg
          height="100%"
          preserveAspectRatio="none"
          style={styles.ola}
          viewBox="0 0 320 350"
          width="100%"
        >
          <Defs>
            <LinearGradient id="ola" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={theme.olaInicio} />
              <Stop offset="1" stopColor={theme.olaFin} />
            </LinearGradient>
          </Defs>
          <Path d="M0 0H320V300C250 350 190 250 110 285C60 307 25 325 0 305Z" fill="url(#ola)" />
        </Svg>
        <View style={[styles.ficha, { backgroundColor: theme.card }]}>
          <LogoVerdeApp alto={86} />
        </View>
      </View>

      <View style={[styles.abajo, { paddingBottom: margenes.bottom + Espacios.m }]}>
        <View style={styles.marca}>
          <Text style={[styles.nombre, { color: theme.text }]}>VerdeApp</Text>
          <Text style={[styles.frase, { color: theme.textMuted }]}>
            {t("auth.bienvenida.frase")}
          </Text>
        </View>

        <View style={styles.botones}>
          <Boton
            alPresionar={() => router.push("/registro")}
            etiqueta={t("auth.bienvenida.unirme")}
          />
          <Boton
            alPresionar={() => router.push("/login")}
            etiqueta={t("auth.bienvenida.yaTengoCuenta")}
            variante="secundario"
          />
        </View>

        <View style={styles.legales}>
          <Pressable
            accessibilityRole="link"
            onPress={() => void abrirDocumentoLegal("terminos-de-uso")}
            style={styles.enlace}
          >
            <Text style={[styles.textoEnlace, { color: theme.link }]}>
              {t("auth.bienvenida.terminos")}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => void abrirDocumentoLegal("privacidad")}
            style={styles.enlace}
          >
            <Text style={[styles.textoEnlace, { color: theme.link }]}>
              {t("auth.bienvenida.privacidad")}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flexGrow: 1 },
  // La ola es corta (40 % de la pantalla) y termina a media ficha; el nombre y la frase se centran en lo que sobra.
  arriba: { justifyContent: "flex-end", alignItems: "center" },
  ola: { position: "absolute", top: 0, left: 0, right: 0, bottom: 30 },
  ficha: {
    width: 136,
    height: 136,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    elevation: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  abajo: { flex: 1, paddingHorizontal: Espacios.xl, paddingTop: Espacios.xl, gap: Espacios.xl },
  marca: { flex: 1, alignItems: "center", justifyContent: "center", gap: Espacios.s },
  nombre: { fontSize: 32, fontWeight: "700" },
  frase: { fontSize: 16, textAlign: "center" },
  botones: { gap: Espacios.s },
  legales: { flexDirection: "row", justifyContent: "center", gap: Espacios.xl },
  enlace: { minHeight: 44, justifyContent: "center" },
  textoEnlace: { textDecorationLine: "underline" },
});
