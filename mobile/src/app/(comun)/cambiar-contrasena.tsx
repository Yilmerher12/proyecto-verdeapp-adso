import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { cambiarContrasena, mensajeDelCambio } from "@/auth/contrasena";
import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { BotonesFijos } from "@/components/BotonesFijos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Pantalla } from "@/components/Pantalla";
import { RequisitosDeContrasena } from "@/components/RequisitosDeContrasena";
import { Tarjeta } from "@/components/Tarjeta";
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
// ¿Impacto? Los campos y los requisitos van en una sola tarjeta y el botón queda fijo abajo (issue #925). Al cambiar, el backend cierra las demás sesiones de la cuenta; esta sigue abierta porque
//           `cambiarContrasena` guarda los tokens nuevos. La web además ofrece «Recupérala por correo»: la
//           app no tiene esa pantalla todavía, por eso no está el enlace.
export default function CambiarContrasena() {
  const theme = useTheme();
  const { t } = useTranslation();
  const margenes = useSafeAreaInsets();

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

  return (
    <Pantalla sinTeclado>
      {/* Sin barra de abajo en esta pantalla: se deja libre el espacio de los gestos del teléfono. */}
      <View style={{ flex: 1, paddingBottom: margenes.bottom, backgroundColor: theme.inset }}>
        <ScrollDeFormulario
          contentContainerStyle={styles.contenedor}
          keyboardShouldPersistTaps="handled"
        >
          {!!error && (
            <Text accessibilityRole="alert" style={[styles.aviso, { color: theme.error }]}>
              {error}
            </Text>
          )}
          {exito && <AvisoExito texto={t("auth.changePassword.successMessage")} />}

          <Tarjeta estilo={styles.tarjeta}>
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
            <RequisitosDeContrasena password={nueva} sinTarjeta />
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
          </Tarjeta>
        </ScrollDeFormulario>
        <BotonesFijos>
          <Boton
            alPresionar={enviar}
            cargando={enviando}
            deshabilitado={!completo}
            estilo={styles.boton}
            etiqueta={t("auth.changePassword.submit")}
          />
        </BotonesFijos>
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenedor: { padding: 16, gap: 12 },
  aviso: { fontSize: 15 },
  tarjeta: { gap: 16 },
  boton: { flex: 1 },
});
