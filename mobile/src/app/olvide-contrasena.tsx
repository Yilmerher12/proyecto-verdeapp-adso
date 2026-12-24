import { useRouter } from "expo-router";
import { Mail } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { api } from "@/api/cliente";
import { mensajeDelCambio } from "@/auth/contrasena";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Pantalla } from "@/components/Pantalla";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";
import { CORREO_MAX_LENGTH, correoValido } from "@/validacion/correo";

// ¿Qué? Pantalla «Olvidé mi contraseña»: un solo campo (el correo) para pedir el enlace de recuperación.
// ¿Para qué? Es la versión móvil de ForgotPasswordPage de la web. El backend manda el correo y el enlace abre la WEB, donde la
//           persona escribe la contraseña nueva (la app no tiene enlaces profundos: no funcionan en Expo Go).
// ¿Impacto? Al enviar, la MISMA pantalla (no es otra ruta) cambia a «Revisa tu correo» con el correo escrito (issue #877): el
//           formulario y el botón de enviar desaparecen, así no se envía dos veces. El texto es SIEMPRE el mismo, exista o no la
//           cuenta (igual que el backend), para no revelar qué correos están registrados. «Volver a iniciar sesión» regresa al
//           login y «¿No llegó? Usar otro correo» vuelve al campo. Un 429 (5 por minuto) o la falta de conexión se dicen con su
//           propio texto, en el formulario, y se puede reintentar.
export default function OlvideContrasena() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const sinMovimiento = useReducirMovimiento();

  const [correo, setCorreo] = useState("");
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Correo al que se mandó el enlace; mientras tenga valor se muestra «Revisa tu correo».
  const [enviadoA, setEnviadoA] = useState<string | null>(null);

  const valido = correoValido(correo);
  const textoDelCampo = tocado && !valido ? t("auth.register.validation.emailInvalid") : undefined;

  async function enviar() {
    if (enviando) return;
    setError(null);
    setEnviando(true);
    try {
      await api.post("/api/v1/auth/forgot-password", { email: correo.trim() });
      setEnviadoA(correo.trim());
      setCorreo("");
      setTocado(false);
    } catch (e) {
      setError(mensajeDelCambio(e, t));
    } finally {
      setEnviando(false);
    }
  }

  // ¿Qué? Vuelve al login. Si la pantalla se abrió sin historial, lo abre directamente.
  function volverAlLogin() {
    if (router.canGoBack()) router.back();
    else router.replace("/login");
  }

  if (enviadoA !== null) {
    return (
      <Pantalla>
        <Animated.View
          entering={sinMovimiento ? undefined : FadeIn.duration(Tiempos.hoja)}
          style={styles.resultado}
        >
          <View style={[styles.circulo, { backgroundColor: `${theme.accent}24` }]}>
            <Mail size={32} color={theme.accent} />
          </View>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t("auth.forgotPassword.revisaTitulo")}
          </Text>
          <Text style={[styles.texto, { color: theme.textMuted }]}>
            {t("auth.forgotPassword.revisaTexto", { correo: enviadoA })}
          </Text>
          <View style={styles.botones}>
            <Boton alPresionar={volverAlLogin} etiqueta={t("auth.forgotPassword.volverLogin")} />
            <Pressable
              accessibilityRole="link"
              onPress={() => setEnviadoA(null)}
              style={styles.enlace}
            >
              <Text style={[styles.textoEnlace, { color: theme.link }]}>
                {t("auth.forgotPassword.otroCorreo")}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </Pantalla>
    );
  }

  return (
    <Pantalla sinTeclado>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.inset }}
      >
        <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
          {t("auth.forgotPassword.subtitle")}
        </Text>

        <CampoDeTexto
          alCambiar={(texto) => {
            setCorreo(texto);
            setError(null);
          }}
          autoComplete="email"
          error={textoDelCampo}
          etiqueta={t("common.email")}
          keyboardType="email-address"
          maxLength={CORREO_MAX_LENGTH}
          onBlur={() => setTocado(true)}
          placeholder={t("common.emailPlaceholder")}
          valor={correo}
        />

        {!!error && (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        )}

        <Boton
          alPresionar={enviar}
          cargando={enviando}
          deshabilitado={!valido}
          etiqueta={t("auth.forgotPassword.submit")}
        />
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: 20, gap: 16 },
  subtitulo: { fontSize: 15 },
  resultado: {
    flex: 1,
    padding: Espacios.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: Espacios.m,
  },
  circulo: {
    width: Medidas.circuloVacio,
    height: Medidas.circuloVacio,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
  },
  titulo: { fontSize: 22, fontWeight: "700", textAlign: "center" },
  texto: { fontSize: 16, textAlign: "center" },
  botones: { alignSelf: "stretch", gap: Espacios.s, marginTop: Espacios.m },
  enlace: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  textoEnlace: { fontWeight: "600" },
});
