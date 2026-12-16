import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { cambiarContrasena, mensajeDelCambio } from "@/auth/contrasena";
import { AvisoExito } from "@/components/AvisoExito";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Pantalla } from "@/components/Pantalla";
import { useTheme } from "@/hooks/use-theme";
import { errorDeContrasena, type ErrorDeContrasena } from "@/validacion/contrasena";

const TEXTO_DEL_ERROR: Record<ErrorDeContrasena, string> = {
  corta: "auth.register.validation.passwordMin",
  "sin-mayuscula": "auth.register.validation.passwordUppercase",
  "sin-minuscula": "auth.register.validation.passwordLowercase",
  "sin-numero": "auth.register.validation.passwordNumber",
};

// ¿Qué? Pantalla «Cambiar contraseña»: contraseña actual, la nueva y su confirmación.
// ¿Para qué? Es la misma de la web (ChangePasswordPage) y la comparten los 4 roles. Los errores salen al
//           salir de cada campo; el botón solo se activa cuando todo está bien.
// ¿Impacto? Al cambiar, el backend cierra las demás sesiones de la cuenta; esta sigue abierta porque
//           `cambiarContrasena` guarda los tokens nuevos. La web además ofrece «Recupérala por correo»: la
//           app no tiene esa pantalla todavía, por eso no está el enlace.
export default function CambiarContrasena() {
  const theme = useTheme();
  const { t } = useTranslation();

  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [tocados, setTocados] = useState({ actual: false, nueva: false, confirmacion: false });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState(false);

  const errorNueva = errorDeContrasena(nueva);
  const coinciden = confirmacion !== "" && confirmacion === nueva;
  const completo = actual !== "" && errorNueva === null && coinciden;

  const tocar = (campo: keyof typeof tocados) => setTocados((p) => ({ ...p, [campo]: true }));
  const textoActual =
    tocados.actual && actual === ""
      ? t("auth.changePassword.validation.currentRequired")
      : undefined;
  const textoNueva = tocados.nueva && errorNueva ? t(TEXTO_DEL_ERROR[errorNueva]) : undefined;
  const textoConfirmacion =
    tocados.confirmacion && !coinciden
      ? t("auth.register.validation.passwordsMismatch")
      : undefined;

  // ¿Qué? Cualquier cambio en un campo borra el aviso de éxito o de error anterior.
  const cambiar = (poner: (texto: string) => void) => (texto: string) => {
    poner(texto);
    setError(null);
    setExito(false);
  };

  async function enviar() {
    setError(null);
    setExito(false);
    setEnviando(true);
    try {
      await cambiarContrasena(actual, nueva);
      setActual("");
      setNueva("");
      setConfirmacion("");
      setTocados({ actual: false, nueva: false, confirmacion: false });
      setExito(true);
    } catch (e) {
      // Se conserva lo escrito para que la persona corrija solo lo que falló.
      setError(mensajeDelCambio(e, t));
    } finally {
      setEnviando(false);
    }
  }

  const requisitos: { texto: string; cumple: boolean }[] = [
    { texto: t("auth.changePassword.requirements.minLength"), cumple: nueva.length >= 8 },
    { texto: t("auth.changePassword.requirements.uppercase"), cumple: /[A-Z]/.test(nueva) },
    { texto: t("auth.changePassword.requirements.lowercase"), cumple: /[a-z]/.test(nueva) },
    { texto: t("auth.changePassword.requirements.number"), cumple: /\d/.test(nueva) },
  ];

  return (
    <Pantalla>
      <ScrollDeFormulario
        contentContainerStyle={styles.contenedor}
        keyboardShouldPersistTaps="handled"
        style={{ backgroundColor: theme.background }}
      >
        <Text style={[styles.subtitulo, { color: theme.textMuted }]}>
          {t("auth.changePassword.subtitle")}
        </Text>

        <CampoDeTexto
          alCambiar={cambiar(setActual)}
          autoComplete="current-password"
          error={textoActual}
          etiqueta={t("auth.changePassword.currentPassword")}
          onBlur={() => tocar("actual")}
          secreto
          valor={actual}
        />
        <CampoDeTexto
          alCambiar={cambiar(setNueva)}
          autoComplete="new-password"
          error={textoNueva}
          etiqueta={t("auth.changePassword.newPassword")}
          onBlur={() => tocar("nueva")}
          secreto
          valor={nueva}
        />

        <View
          accessibilityLabel={t("auth.changePassword.requirements.title")}
          style={[styles.requisitos, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          <Text style={[styles.tituloRequisitos, { color: theme.text }]}>
            {t("auth.changePassword.requirements.title")}
          </Text>
          {requisitos.map((r) => (
            <Text key={r.texto} style={{ color: r.cumple ? theme.link : theme.textMuted }}>
              {r.cumple ? "✓ " : "○ "}
              {r.texto}
            </Text>
          ))}
        </View>

        <CampoDeTexto
          alCambiar={cambiar(setConfirmacion)}
          autoComplete="new-password"
          error={textoConfirmacion}
          etiqueta={t("auth.changePassword.confirmPassword")}
          onBlur={() => tocar("confirmacion")}
          secreto
          valor={confirmacion}
        />
        {coinciden && (
          <Text style={{ color: theme.link }}>✓ {t("auth.changePassword.passwordsMatch")}</Text>
        )}

        {!!error && (
          <Text accessibilityRole="alert" style={[styles.aviso, { color: theme.error }]}>
            {error}
          </Text>
        )}
        {exito && <AvisoExito texto={t("auth.changePassword.successMessage")} />}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !completo || enviando }}
          disabled={!completo || enviando}
          onPress={enviar}
          style={[
            styles.boton,
            { backgroundColor: theme.accent, opacity: !completo || enviando ? 0.5 : 1 },
          ]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t("auth.changePassword.submit")}
            </Text>
          )}
        </Pressable>
      </ScrollDeFormulario>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: 20, gap: 16 },
  subtitulo: { fontSize: 15 },
  requisitos: { borderWidth: 1, borderRadius: 8, padding: 12, gap: 4 },
  tituloRequisitos: { fontWeight: "600", marginBottom: 2 },
  aviso: { fontSize: 15 },
  boton: { alignItems: "center", justifyContent: "center", borderRadius: 8, minHeight: 48 },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
