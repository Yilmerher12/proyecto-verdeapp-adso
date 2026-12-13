import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { useTheme } from "@/hooks/use-theme";
import { tiempoRelativo } from "@/notificaciones/tiempo";

type EstadoShut = components["schemas"]["EstadoShutResponse"];

// ¿Qué? Tarjeta «Reportar SHUT lleno» del Inicio del Residente, con sus tres estados: normal (botón para reportar),
//       confirmación (ventana «¿Reportar que el SHUT está lleno?», siempre) y ya reportado (ámbar, botón apagado).
// ¿Para qué? Es la sección de reporte del panel del Residente de la web. En el celular la confirmación se usa siempre
//           porque es fácil tocar sin querer.
// ¿Impacto? Si el envío falla (sin conexión, límite de peticiones, el SHUT ya estaba reportado) el motivo sale dentro de
//           la ventana, que sigue abierta, y el botón «Reportar» sigue disponible. Si falló cargar el estado, la tarjeta
//           deja reportar igual (el backend rechaza un doble reporte) y ofrece «Reintentar» para ver el estado real.
//           Al reportar bien se vuelve a pedir el estado (`alReportar`) y la tarjeta pasa a «Ya reportado».
export function TarjetaShut({
  estado,
  cargando,
  errorDeCarga,
  nombreConjunto,
  alReportar,
  alReintentar,
}: {
  estado: EstadoShut | null;
  cargando: boolean;
  errorDeCarga: boolean;
  nombreConjunto: string | null;
  alReportar: () => Promise<void>;
  alReintentar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorDeEnvio, setErrorDeEnvio] = useState<string | null>(null);

  const yaReportado = !!estado?.lleno;

  async function reportar() {
    setEnviando(true);
    setErrorDeEnvio(null);
    try {
      await api.post("/api/v1/notificaciones/enviar", { tipo: "SHUT_LLENO" });
      setConfirmando(false);
      await alReportar();
    } catch (e) {
      setErrorDeEnvio(mensajeDeError(e, t("common.actionError"), t));
    } finally {
      setEnviando(false);
    }
  }

  function cerrar() {
    setConfirmando(false);
    setErrorDeEnvio(null);
  }

  const colorDelTitulo = yaReportado ? theme.onWarningSoft : theme.text;

  return (
    <View
      style={[
        styles.tarjeta,
        {
          backgroundColor: yaReportado ? theme.warningSoft : theme.card,
          borderColor: yaReportado ? theme.warning : theme.border,
        },
      ]}
    >
      <Text accessibilityRole="header" style={[styles.titulo, { color: colorDelTitulo }]}>
        {yaReportado ? t("inicioResidente.shut.tituloLleno") : t("inicioResidente.shut.titulo")}
      </Text>

      {yaReportado ? (
        <>
          {!!estado?.created_at && (
            <Text style={{ color: theme.onWarningSoft, fontSize: 13 }}>
              {t("inicioResidente.shut.reportadoHace", {
                tiempo: tiempoRelativo(estado.created_at, t),
              })}
            </Text>
          )}
          <Text style={{ color: theme.onWarningSoft }}>
            {t("inicioResidente.shut.advertencia")}
          </Text>
        </>
      ) : (
        <Text style={{ color: theme.textMuted }}>{t("inicioResidente.shut.descripcion")}</Text>
      )}

      {errorDeCarga && (
        <View style={styles.filaError}>
          <Text accessibilityRole="alert" style={{ color: theme.error, flex: 1 }}>
            {t("inicioResidente.shut.errorDeCarga")}
          </Text>
          <Pressable accessibilityRole="button" onPress={alReintentar} style={styles.reintentar}>
            <Text style={{ color: theme.link, fontWeight: "700" }}>{t("estados.reintentar")}</Text>
          </Pressable>
        </View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: yaReportado || (cargando && !errorDeCarga) }}
        disabled={yaReportado || (cargando && !errorDeCarga)}
        onPress={() => setConfirmando(true)}
        style={[
          styles.boton,
          {
            backgroundColor: yaReportado ? "transparent" : theme.warning,
            borderColor: theme.warning,
            borderWidth: yaReportado ? 2 : 0,
            opacity: cargando && !errorDeCarga && !yaReportado ? 0.5 : 1,
          },
        ]}
      >
        <SymbolView
          name={
            yaReportado
              ? { ios: "checkmark.seal", android: "verified" }
              : { ios: "bell", android: "notifications" }
          }
          size={20}
          tintColor={yaReportado ? theme.onWarningSoft : theme.onWarning}
        />
        <Text
          style={[
            styles.textoBoton,
            { color: yaReportado ? theme.onWarningSoft : theme.onWarning },
          ]}
        >
          {yaReportado ? t("inicioResidente.shut.yaReportado") : t("inicioResidente.shut.boton")}
        </Text>
      </Pressable>

      <Modal transparent animationType="fade" visible={confirmando} onRequestClose={cerrar}>
        <View accessibilityViewIsModal style={styles.fondo}>
          <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
            <Text accessibilityRole="header" style={[styles.tituloVentana, { color: theme.text }]}>
              {t("inicioResidente.shut.confirmTitulo")}
            </Text>
            <Text style={{ color: theme.text }}>
              {nombreConjunto
                ? t("inicioResidente.shut.confirmDescripcion", { conjunto: nombreConjunto })
                : t("inicioResidente.shut.confirmDescripcionSinNombre")}
            </Text>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              {t("inicioResidente.shut.anonimo")}
            </Text>
            {!!errorDeEnvio && (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {errorDeEnvio}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: enviando }}
              disabled={enviando}
              onPress={() => void reportar()}
              style={[
                styles.botonVentana,
                { backgroundColor: theme.warning, opacity: enviando ? 0.6 : 1 },
              ]}
            >
              {enviando ? (
                <ActivityIndicator color={theme.onWarning} />
              ) : (
                <Text style={[styles.textoBoton, { color: theme.onWarning }]}>
                  {t("inicioResidente.shut.confirmar")}
                </Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={enviando}
              onPress={cerrar}
              style={[
                styles.botonVentana,
                { backgroundColor: theme.inset, borderColor: theme.borderControl, borderWidth: 1 },
              ]}
            >
              <Text style={[styles.textoBoton, { color: theme.text }]}>{t("common.cancel")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 10 },
  titulo: { fontSize: 18, fontWeight: "700" },
  filaError: { flexDirection: "row", alignItems: "center", gap: 8 },
  reintentar: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  boton: {
    flexDirection: "row",
    gap: 8,
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 },
  ventana: { borderRadius: 16, padding: 20, gap: 12 },
  tituloVentana: { fontSize: 18, fontWeight: "700" },
  botonVentana: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
});
