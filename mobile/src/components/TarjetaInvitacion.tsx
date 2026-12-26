import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Mail } from "lucide-react-native";
import { Boton } from "@/components/Boton";
import { CirculoIcono } from "@/components/CirculoIcono";
import { Espacios } from "@/constants/theme";

import { mensajeDeError } from "@/api/mensaje-de-error";
import type { Invitacion } from "@/hooks/use-inicio-reciclador";
import { Tarjeta } from "@/components/Tarjeta";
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
    <Tarjeta estilo={styles.tarjeta}>
      <View style={styles.encabezado}>
        <CirculoIcono color={theme.accent} fondo={theme.secundario} icono={Mail} />
        <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
          {t("inicioReciclador.invitacionNueva")}
        </Text>
      </View>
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
        <Boton
          accesibilidad={t("inicioReciclador.rechazarAria", {
            conjunto: invitacion.nombre_conjunto,
          })}
          alPresionar={() => void responder(false)}
          deshabilitado={enviando}
          estilo={styles.boton}
          etiqueta={t("inicioReciclador.rechazar")}
          variante="secundario"
        />
        <Boton
          accesibilidad={t("inicioReciclador.aceptarAria", {
            conjunto: invitacion.nombre_conjunto,
          })}
          alPresionar={() => void responder(true)}
          cargando={enviando}
          estilo={styles.boton}
          etiqueta={t("inicioReciclador.aceptar")}
        />
      </View>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 12, gap: 6 },
  nombre: { fontSize: 16, fontWeight: "700" },
  encabezado: { flexDirection: "row", alignItems: "center", gap: Espacios.m },
  botones: { flexDirection: "row", gap: Espacios.s, marginTop: 4 },
  boton: { flex: 1, paddingHorizontal: Espacios.m },
});
