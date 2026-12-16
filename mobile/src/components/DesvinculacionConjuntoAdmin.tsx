import { useState } from "react";
import { AccessibilityInfo, Modal, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { EvitarTeclado } from "@/components/EvitarTeclado";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Máximo de caracteres del motivo. Es `DESVINCULACION_MOTIVO_MAX_LENGTH` de la web y del backend (`be/app/schemas/desvinculacion.py`).
const MOTIVO_MAX = 1000;

// ¿Qué? «Tu rol como administrador»: el botón para pedir dejar de administrar ESTE conjunto, con un motivo opcional y una confirmación.
//       Si ya hay una solicitud pendiente, en lugar del botón sale un aviso «Solicitud de desvinculación pendiente».
// ¿Para qué? Es `DesvinculacionConjunto.tsx` de la web (RQF-016, HU-022). La solicitud llega al Administrador del Sistema, que la aprueba
//           o la rechaza; mientras tanto la persona sigue administrando el conjunto.
// ¿Impacto? Va al final de «Resumen», apartado y en rojo, porque no es una acción de todos los días. Siempre pide confirmación en una
//           ventana que explica qué pasa. Se envía con `POST …/solicitar-desvinculacion` (`motivo` o `null`). Si falla, el motivo sale en la
//           ventana y lo escrito se conserva; si sale bien, se cierra, se avisa a los lectores de pantalla y `alEnviada` vuelve a pedir
//           los conjuntos para que aparezca el aviso de pendiente.
export function DesvinculacionConjuntoAdmin({
  idConjunto,
  tieneSolicitudPendiente,
  alEnviada,
}: {
  idConjunto: string;
  tieneSolicitudPendiente: boolean;
  alEnviada: () => Promise<void> | void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminConjunto.desvinculacion";
  const [abierta, setAbierta] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cerrar() {
    setAbierta(false);
    setError(null);
  }

  async function solicitar() {
    setEnviando(true);
    setError(null);
    try {
      await api.post(
        `/api/v1/conjunto-panel/mis-conjuntos/${idConjunto}/solicitar-desvinculacion`,
        { motivo: motivo.trim() || null },
      );
      setAbierta(false);
      setMotivo("");
      AccessibilityInfo.announceForAccessibility(t(`${k}.successMessage`));
      await alEnviada();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorDefault`), t));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={[styles.seccion, { borderTopColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.textMuted }]}>
        {t(`${k}.sectionTitle`)}
      </Text>

      {tieneSolicitudPendiente ? (
        <View style={[styles.pendiente, { backgroundColor: theme.warningSoft }]}>
          <SymbolView
            name={{ ios: "clock", android: "schedule" }}
            size={16}
            tintColor={theme.onWarningSoft}
          />
          <Text style={{ color: theme.onWarningSoft, fontWeight: "700", flexShrink: 1 }}>
            {t(`${k}.pendingBadge`)}
          </Text>
        </View>
      ) : (
        <>
          <Boton
            alPresionar={() => setAbierta(true)}
            etiqueta={t(`${k}.solicitarButton`)}
            icono={{ ios: "person.badge.minus", android: "person_remove" }}
            variante="peligro"
          />
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.clarification`)}</Text>
        </>
      )}

      <Modal
        transparent
        animationType="fade"
        visible={abierta}
        onRequestClose={() => {
          if (!enviando) cerrar();
        }}
      >
        <EvitarTeclado>
          <View accessibilityViewIsModal style={styles.fondo}>
            <ScrollDeFormulario
              contentContainerStyle={styles.centrado}
              keyboardShouldPersistTaps="handled"
            >
              <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
                <Text
                  accessibilityRole="header"
                  style={[styles.tituloVentana, { color: theme.text }]}
                >
                  {t(`${k}.solicitarButton`)}
                </Text>
                <Text style={{ color: theme.text }}>{t(`${k}.clarification`)}</Text>
                <CampoDeTexto
                  alCambiar={(texto) => {
                    setMotivo(texto);
                    setError(null);
                  }}
                  ayuda={t("common.charCount", { actual: motivo.length, max: MOTIVO_MAX })}
                  editable={!enviando}
                  etiqueta={t(`${k}.motivoLabel`)}
                  maxLength={MOTIVO_MAX}
                  multiline
                  numberOfLines={3}
                  placeholder={t(`${k}.motivoPlaceholder`)}
                  valor={motivo}
                />
                {error ? (
                  <Text accessibilityRole="alert" style={{ color: theme.error }}>
                    {error}
                  </Text>
                ) : null}
                <Boton
                  alPresionar={() => void solicitar()}
                  cargando={enviando}
                  etiqueta={t(`${k}.submit`)}
                  variante="peligro"
                />
                <Boton
                  alPresionar={cerrar}
                  deshabilitado={enviando}
                  etiqueta={t("common.cancel")}
                  variante="secundario"
                />
              </View>
            </ScrollDeFormulario>
          </View>
        </EvitarTeclado>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { borderTopWidth: 1, paddingTop: 14, gap: 8, marginTop: 8 },
  titulo: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  pendiente: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
  centrado: { flexGrow: 1, justifyContent: "center", padding: 24 },
  ventana: { borderRadius: 16, padding: 20, gap: 12 },
  tituloVentana: { fontSize: 18, fontWeight: "700" },
});
