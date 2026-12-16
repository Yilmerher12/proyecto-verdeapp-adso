import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { api } from "@/api/cliente";
import { mensajeDelCambio } from "@/auth/contrasena";
import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Pantalla } from "@/components/Pantalla";
import { useTheme } from "@/hooks/use-theme";
import { CORREO_MAX_LENGTH, correoValido } from "@/validacion/correo";

// ¿Qué? Pantalla «Olvidé mi contraseña»: un solo campo (el correo) para pedir el enlace de recuperación.
// ¿Para qué? Es la versión móvil de ForgotPasswordPage de la web. El backend manda el correo y el enlace abre la WEB, donde la
//           persona escribe la contraseña nueva (la app no tiene enlaces profundos: no funcionan en Expo Go).
// ¿Impacto? El mensaje de éxito es SIEMPRE el mismo, exista o no la cuenta (igual que el backend), para no revelar qué
//           correos están registrados. Un 429 (5 por minuto) o la falta de conexión se dicen con su propio texto.
export default function OlvideContrasena() {
  const theme = useTheme();
  const { t } = useTranslation();

  const [correo, setCorreo] = useState("");
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);

  const valido = correoValido(correo);
  const textoDelCampo = tocado && !valido ? t("auth.register.validation.emailInvalid") : undefined;

  async function enviar() {
    setError(null);
    setExito(false);
    setEnviando(true);
    try {
      await api.post("/api/v1/auth/forgot-password", { email: correo.trim() });
      setExito(true);
      setCorreo("");
      setTocado(false);
    } catch (e) {
      setError(mensajeDelCambio(e, t));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.background }}
      >
        <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
          {t("auth.forgotPassword.subtitle")}
        </Text>

        <CampoDeTexto
          alCambiar={(texto) => {
            setCorreo(texto);
            setError(null);
            setExito(false);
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
        {exito && <AvisoExito texto={t("auth.forgotPassword.successMessage")} />}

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
});
