import { useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";

import { CORREO_MAX_LENGTH, correoValido } from "@/admin-conjunto/correo";
import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { marcarInvitacionEnviada } from "@/avisos/invitacion-enviada";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El formulario de «Invitar reciclador»: un solo campo, el correo, que deja la invitación como pendiente hasta que se acepte
//       (POST /api/v1/reciclador-conjunto/invitar con `correo_reciclador` e `id_conjunto_residencial`).
// ¿Para qué? Es `InvitarRecicladorModal.tsx` de la web, en pantalla completa (sección 3.1 del prototipo).
// ¿Impacto? El correo se valida al salir del campo y al invitar; el botón no se apaga por un correo vacío, así que quien toca «Invitar»
//           sin escribir ve por qué no pasó. Si el servidor rechaza (el correo no es de un reciclador, ya está autorizado, etc.) se
//           dice el motivo y no se pierde lo escrito. Al invitar bien se avisa a los lectores de pantalla y se llama a `alInvitado`.
export function FormularioInvitarReciclador({
  idConjunto,
  alCancelar,
  alInvitado,
}: {
  idConjunto: string;
  alCancelar: () => void;
  alInvitado: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.invitar";
  const [correo, setCorreo] = useState("");
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorCorreo = !correo.trim()
    ? t(`${k}.correoRequerido`)
    : !correoValido(correo)
      ? t("auth.register.validation.emailInvalid")
      : undefined;

  async function invitar() {
    setTocado(true);
    if (errorCorreo) return;
    setEnviando(true);
    setError(null);
    try {
      await api.post("/api/v1/reciclador-conjunto/invitar", {
        correo_reciclador: correo.trim(),
        id_conjunto_residencial: idConjunto,
      });
      AccessibilityInfo.announceForAccessibility(t(`${k}.exito`));
      marcarInvitacionEnviada();
      alInvitado();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorPorDefecto`), t));
      setEnviando(false);
    }
  }

  return (
    <View style={styles.formulario}>
      <Text style={{ color: theme.textMuted }}>{t(`${k}.pista`)}</Text>
      <CampoDeTexto
        alCambiar={(texto) => {
          setCorreo(texto);
          setError(null);
        }}
        autoComplete="email"
        error={tocado ? errorCorreo : undefined}
        etiqueta={t("common.email")}
        keyboardType="email-address"
        maxLength={CORREO_MAX_LENGTH}
        onBlur={() => setTocado(true)}
        placeholder={t(`${k}.ejemplo`)}
        valor={correo}
      />

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          disabled={enviando}
          onPress={alCancelar}
          style={[
            styles.boton,
            { backgroundColor: theme.inset, borderColor: theme.borderControl, borderWidth: 1 },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.text }]}>{t("common.cancel")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: enviando, busy: enviando }}
          disabled={enviando}
          onPress={() => void invitar()}
          style={[styles.boton, { backgroundColor: theme.accent, opacity: enviando ? 0.5 : 1 }]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t(`${k}.boton`)}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  botones: { flexDirection: "row", gap: 12 },
  boton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    minHeight: 48,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
