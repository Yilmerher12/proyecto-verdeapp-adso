import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { mensajeDelLogin } from "@/auth/errores";
import { useSesion } from "@/auth/SesionProvider";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EvitarTeclado } from "@/components/EvitarTeclado";
import { Boton } from "@/components/Boton";
import { Espacios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla de login: correo, contraseña y botón para entrar.
// ¿Para qué? Se llega desde «Ya tengo una cuenta» de la bienvenida. Es la versión móvil del login de la web.
// ¿Impacto? Al entrar bien, SesionProvider cambia el estado a "con-sesion" y la navegación (_layout.tsx)
//           lleva sola a la pantalla inicial: aquí no hay ninguna redirección escrita a mano.
//           El botón queda deshabilitado mientras falte el correo o la contraseña. Es solo el formulario, arriba (así el teclado casi
//           nunca lo tapa): sin logo ni título, que viven en la bienvenida (issue #876). A la derecha de la contraseña, pegado a ella,
//           «¿Olvidaste tu contraseña?» (abre /olvide-contrasena) y bajo el botón «¿No tienes cuenta? Regístrate» (abre /registro). Las dos pantallas existen solo sin sesión, igual que esta. Va dentro de <EvitarTeclado> porque no usa
//           <Pantalla>: sin eso el teclado tapaba la contraseña (issue #844).
export default function Login() {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { iniciarSesion, sesionExpirada } = useSesion();

  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const completo = correo.trim() !== "" && password !== "";
  const aviso = error ?? (sesionExpirada ? t("auth.login.sessionExpired") : null);

  async function enviar() {
    setError(null);
    setEnviando(true);
    try {
      await iniciarSesion(correo.trim(), password);
    } catch (e) {
      setError(mensajeDelLogin(e, t));
      setEnviando(false);
    }
    // Si entró bien, esta pantalla desaparece sola: no se vuelve a tocar su estado.
  }

  // ¿Qué? Abre otra pantalla sin sesión (recuperar contraseña o registro) y borra el error del intento anterior.
  // ¿Para qué? El login se queda montado debajo de esas pantallas: al volver, el aviso «Credenciales incorrectas» seguía ahí aunque
  //           la persona ya hubiera dejado la pantalla. Escribir en un campo también borra el aviso.
  function irA(ruta: "/olvide-contrasena" | "/registro") {
    setError(null);
    router.push(ruta);
  }

  return (
    <EvitarTeclado>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.inset }}
      >
        <CampoDeTexto
          alCambiar={(texto) => {
            setCorreo(texto);
            setError(null);
          }}
          autoComplete="email"
          etiqueta={t("common.email")}
          keyboardType="email-address"
          placeholder={t("common.emailPlaceholder")}
          valor={correo}
        />
        <CampoDeTexto
          alCambiar={(texto) => {
            setPassword(texto);
            setError(null);
          }}
          autoComplete="current-password"
          etiqueta={t("common.password")}
          placeholder={t("common.passwordPlaceholder")}
          secreto
          valor={password}
        />
        <Pressable
          accessibilityRole="link"
          onPress={() => irA("/olvide-contrasena")}
          style={styles.enlaceDerecha}
        >
          <Text style={{ color: theme.link, fontWeight: "600" }}>
            {t("auth.login.forgotPassword")}
          </Text>
        </Pressable>

        {aviso && (
          <Text accessibilityRole="alert" style={[styles.aviso, { color: theme.error }]}>
            {aviso}
          </Text>
        )}

        <Boton
          alPresionar={enviar}
          cargando={enviando}
          deshabilitado={!completo}
          etiqueta={t("auth.login.submit")}
        />

        <View style={styles.registro}>
          <Text style={{ color: theme.textMuted }}>{t("auth.login.noAccount")}</Text>
          <Pressable accessibilityRole="link" hitSlop={8} onPress={() => irA("/registro")}>
            <Text style={{ color: theme.link, fontWeight: "700" }}>
              {t("auth.login.createAccountLink")}
            </Text>
          </Pressable>
        </View>
      </ScrollDeFormulario>
    </EvitarTeclado>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexGrow: 1, padding: Espacios.xl, gap: Espacios.m },
  enlaceDerecha: {
    alignSelf: "flex-end",
    minHeight: 44,
    justifyContent: "center",
    marginTop: -Espacios.s,
  },
  registro: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
  },
  aviso: { textAlign: "center" },
});
