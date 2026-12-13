import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { useTheme } from "@/hooks/use-theme";
import {
  claveBloqueo,
  type ConjuntoAutorizado,
  type EstadoRecicladorConjunto,
  type TipoAviso,
} from "@/reciclador/reglas";

type Accion = {
  tipo: TipoAviso;
  clave: "llegada" | "shutLleno" | "shutLibre" | "finalizacion";
  icono: SymbolViewProps["name"];
  // ¿Qué? El color cuenta algo: verde = lo positivo y disponible (llegar, SHUT libre), ámbar = la alerta (SHUT lleno) y neutro
  //       = el cierre (finalizar). El ícono y el texto siempre acompañan al color: el significado no depende solo de él.
  color: "accent" | "warning" | "neutro";
};

const ACCIONES: Accion[] = [
  {
    tipo: "LLEGADA_RECICLADOR",
    clave: "llegada",
    icono: { ios: "box.truck.fill", android: "local_shipping" },
    color: "accent",
  },
  {
    tipo: "SHUT_LLENO",
    clave: "shutLleno",
    icono: { ios: "exclamationmark.triangle.fill", android: "warning" },
    color: "warning",
  },
  {
    tipo: "SHUT_LIBRE",
    clave: "shutLibre",
    icono: { ios: "checkmark.circle.fill", android: "check_circle" },
    color: "accent",
  },
  {
    tipo: "FINALIZACION_RECICLADOR",
    clave: "finalizacion",
    icono: { ios: "door.left.hand.open", android: "logout" },
    color: "neutro",
  },
];

type Confirmacion = { tipo: TipoAviso; idConjunto: string; nombre: string };

// ¿Qué? Los 4 botones de aviso del Reciclador («Llegué al conjunto», «SHUT está lleno», «SHUT ya está libre», «Finalicé
//       separación»), apilados a ancho completo, cada uno con ícono y texto, y la ventana que pide confirmar antes de enviar.
// ¿Para qué? Avisan a los residentes y al administrador del conjunto elegido (prototipo, sección 3.3). Un botón que no se puede usar
//           queda apagado, sin responder al toque, con una razón corta debajo; son las mismas reglas del backend (`claveBloqueo`).
// ¿Impacto? El aviso se manda al conjunto que había al abrir la confirmación (se guarda en `confirmacion`): si el conjunto elegido
//           cambia mientras confirma, el aviso no se va a otro por sorpresa. Si el estado cambió y ya no se puede, la ventana lo
//           explica y no deja enviar. Si el servidor rechaza, el motivo sale dentro de la ventana y se vuelven a pedir los datos.
export function BotonesDeAviso({
  conjunto,
  estados,
  alCambiar,
}: {
  conjunto: ConjuntoAutorizado;
  estados: EstadoRecicladorConjunto[];
  alCambiar: () => Promise<void>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [confirmacion, setConfirmacion] = useState<Confirmacion | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  const estadoDe = (id: string) => estados.find((e) => e.id_conjunto_residencial === id);

  const colores = (color: Accion["color"]) =>
    color === "accent"
      ? { fondo: theme.accent, texto: theme.onAccent }
      : color === "warning"
        ? { fondo: theme.warning, texto: theme.onWarning }
        : { fondo: theme.text, texto: theme.background };

  function abrir(tipo: TipoAviso) {
    setError(null);
    setConfirmacion({
      tipo,
      idConjunto: conjunto.id_conjunto_residencial,
      nombre: conjunto.nombre_conjunto,
    });
  }

  function cerrar() {
    setConfirmacion(null);
    setError(null);
  }

  async function enviar() {
    if (!confirmacion) return;
    const accion = ACCIONES.find((a) => a.tipo === confirmacion.tipo);
    setEnviando(true);
    setError(null);
    try {
      await api.post("/api/v1/notificaciones/enviar", {
        tipo: confirmacion.tipo,
        id_conjunto_residencial: confirmacion.idConjunto,
      });
      setConfirmacion(null);
      setAviso(
        t("inicioReciclador.avisoEnviado", {
          label: t(`inicioReciclador.acciones.${accion?.clave}`),
        }),
      );
      if (temporizador.current) clearTimeout(temporizador.current);
      temporizador.current = setTimeout(() => setAviso(null), 5000);
      await alCambiar();
    } catch (e) {
      setError(mensajeDeError(e, t("common.actionError"), t));
      await alCambiar();
    } finally {
      setEnviando(false);
    }
  }

  const accionConfirmada = ACCIONES.find((a) => a.tipo === confirmacion?.tipo);
  const motivo = confirmacion
    ? claveBloqueo(confirmacion.tipo, estadoDe(confirmacion.idConjunto))
    : null;
  const coloresVentana = colores(accionConfirmada?.color ?? "accent");

  return (
    <View style={styles.todo}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("inicioReciclador.enviarTitulo")}
      </Text>
      <Text style={{ color: theme.textMuted }}>
        {t("inicioReciclador.enviarSubtitulo", { conjunto: conjunto.nombre_conjunto })}
      </Text>

      {ACCIONES.map((accion) => {
        const razon = claveBloqueo(accion.tipo, estadoDe(conjunto.id_conjunto_residencial));
        const apagado = razon !== null;
        const c = colores(accion.color);
        const texto = t(`inicioReciclador.acciones.${accion.clave}`);
        return (
          <View key={accion.tipo} style={styles.accion}>
            <Pressable
              accessibilityRole="button"
              accessibilityHint={razon ? t(`inicioReciclador.razon.${razon}`) : undefined}
              accessibilityState={{ disabled: apagado }}
              disabled={apagado}
              onPress={() => abrir(accion.tipo)}
              style={[
                styles.boton,
                apagado
                  ? { backgroundColor: theme.inset, borderColor: theme.border, borderWidth: 1 }
                  : { backgroundColor: c.fondo },
              ]}
            >
              <SymbolView
                name={accion.icono}
                size={22}
                tintColor={apagado ? theme.textMuted : c.texto}
              />
              <Text style={[styles.textoBoton, { color: apagado ? theme.textMuted : c.texto }]}>
                {texto}
              </Text>
            </Pressable>
            {razon ? (
              <Text style={[styles.razon, { color: theme.textMuted }]}>
                {t(`inicioReciclador.razon.${razon}`)}
              </Text>
            ) : null}
          </View>
        );
      })}

      <Text accessibilityLiveRegion="polite" style={{ color: theme.accent, fontWeight: "600" }}>
        {aviso ?? ""}
      </Text>

      <Modal
        transparent
        animationType="fade"
        visible={confirmacion !== null}
        onRequestClose={cerrar}
      >
        <View accessibilityViewIsModal style={styles.fondo}>
          <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
            <Text accessibilityRole="header" style={[styles.tituloVentana, { color: theme.text }]}>
              {accionConfirmada
                ? t(`inicioReciclador.confirmTitulos.${accionConfirmada.clave}`)
                : ""}
            </Text>
            <Text style={{ color: theme.text }}>
              {t("inicioReciclador.confirmDescripcion", { conjunto: confirmacion?.nombre ?? "" })}
            </Text>
            {motivo ? (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {t(`inicioReciclador.motivo.${motivo}`)}
              </Text>
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {error}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: enviando || motivo !== null }}
              disabled={enviando || motivo !== null}
              onPress={() => void enviar()}
              style={[
                styles.botonVentana,
                { backgroundColor: coloresVentana.fondo, opacity: enviando || motivo ? 0.5 : 1 },
              ]}
            >
              {enviando ? (
                <ActivityIndicator color={coloresVentana.texto} />
              ) : (
                <Text style={[styles.textoBoton, { color: coloresVentana.texto }]}>
                  {t("inicioReciclador.enviarAviso")}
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
  todo: { gap: 10 },
  titulo: { fontSize: 18, fontWeight: "700" },
  accion: { gap: 4 },
  boton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 56,
    borderRadius: 10,
    paddingHorizontal: 16,
  },
  textoBoton: { fontSize: 16, fontWeight: "700" },
  razon: { fontSize: 13, paddingHorizontal: 4 },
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
