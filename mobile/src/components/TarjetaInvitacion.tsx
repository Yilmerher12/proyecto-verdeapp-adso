import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import type { Invitacion } from "@/hooks/use-inicio-reciclador";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Una invitación de un Administrador de Conjunto al Reciclador: el conjunto, quién lo invita y «Aceptar» / «Rechazar».
// ¿Para qué? Es la tarjeta compacta del Inicio del Reciclador (prototipo, sección 3.1). Al aceptar, el conjunto pasa a «Mis
//           conjuntos»; al rechazar, la invitación desaparece. Las dos respuestas las resuelve `alResponder` (pide al servidor y
//           vuelve a cargar el Inicio).
// ¿Impacto? Mientras se envía, los dos botones se apagan para que un doble toque no responda dos veces. Si el servidor falla, el
//           motivo sale dentro de la tarjeta y los botones quedan listos para reintentar. Los botones miden 48 px y llevan el
//           nombre del conjunto para quien usa lector de pantalla.
export function TarjetaInvitacion({
  invitacion,
  alResponder,
}: {
  invitacion: Invitacion;
  alResponder: (aceptar: boolean) => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function responder(aceptar: boolean) {
    setEnviando(true);
    setError(null);
    try {
      await alResponder(aceptar);
    } catch (e) {
      setError(mensajeDeError(e, t("common.actionError"), t));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text style={[styles.nombre, { color: theme.text }]}>{invitacion.nombre_conjunto}</Text>
      <Text style={{ color: theme.textMuted }}>{invitacion.direccion_conjunto}</Text>
      <Text style={{ color: theme.text }}>
        {t("inicioReciclador.invitadoPor", { nombre: invitacion.invitado_por_nombre })}
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}
      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("inicioReciclador.aceptarAria", {
            conjunto: invitacion.nombre_conjunto,
          })}
          accessibilityState={{ disabled: enviando }}
          disabled={enviando}
          onPress={() => void responder(true)}
          style={[styles.boton, { backgroundColor: theme.accent, opacity: enviando ? 0.6 : 1 }]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t("inicioReciclador.aceptar")}
            </Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("inicioReciclador.rechazarAria", {
            conjunto: invitacion.nombre_conjunto,
          })}
          accessibilityState={{ disabled: enviando }}
          disabled={enviando}
          onPress={() => void responder(false)}
          style={[
            styles.boton,
            { borderColor: theme.borderControl, borderWidth: 1, opacity: enviando ? 0.6 : 1 },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.text }]}>
            {t("inicioReciclador.rechazar")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 6 },
  nombre: { fontSize: 16, fontWeight: "700" },
  botones: { flexDirection: "row", gap: 8, marginTop: 4 },
  boton: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
