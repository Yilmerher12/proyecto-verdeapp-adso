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

import { crearTema } from "@/agenda/api";
import { AGENDA_TEXTO_MAX_LENGTH } from "@/agenda/reglas";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El formulario para agregar un tema a la agenda: el texto (obligatorio, de hasta 1000 caracteres) y una foto de soporte opcional.
// ¿Para qué? Es el formulario en pantalla completa de la sección 5 del prototipo (en la web es un recuadro dentro de la lista). La foto se
//           sube en cuanto se elige a `POST /uploads/adjunto` y el tema se guarda con su dirección (`url_evidencia`), como en la web.
// ¿Impacto? «Guardar tema» se apaga mientras sube la foto o se guarda. Si el guardado falla se queda el motivo y no se pierde el texto ni
//           la foto. El error de «texto vacío» aparece al intentar guardar, anclado al campo.
export function FormularioTemaAgenda({
  idConjunto,
  nombreConjunto,
  alCancelar,
  alGuardado,
}: {
  idConjunto: string;
  nombreConjunto: string;
  alCancelar: () => void;
  alGuardado: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const imagen = useImagenAdjunta();
  const [texto, setTexto] = useState("");
  const [intento, setIntento] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorTexto = texto.trim() ? undefined : t("agenda.textRequired");

  async function guardar() {
    setIntento(true);
    if (errorTexto) return;
    setGuardando(true);
    setError(null);
    try {
      await crearTema(idConjunto, { texto: texto.trim(), url_evidencia: imagen.url || null });
      AccessibilityInfo.announceForAccessibility(t("agenda.createdToast"));
      alGuardado();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("agenda.errorDefault"), t));
      setGuardando(false);
    }
  }

  const apagado = guardando || imagen.subiendo;

  return (
    <View style={styles.formulario}>
      <Text style={{ color: theme.textMuted }}>{nombreConjunto}</Text>
      <CampoDeTexto
        alCambiar={(valor) => {
          setTexto(valor);
          setError(null);
        }}
        ayuda={`${texto.length}/${AGENDA_TEXTO_MAX_LENGTH}`}
        error={intento ? errorTexto : undefined}
        etiqueta={t("agenda.textLabel")}
        maxLength={AGENDA_TEXTO_MAX_LENGTH}
        multiline
        placeholder={t("agenda.textPlaceholder")}
        valor={texto}
      />
      <ImagenAdjunta etiqueta={t("agenda.evidenceLabel")} imagen={imagen} />

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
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
          accessibilityState={{ disabled: apagado, busy: guardando }}
          disabled={apagado}
          onPress={() => void guardar()}
          style={[styles.boton, { backgroundColor: theme.accent, opacity: apagado ? 0.5 : 1 }]}
        >
          {guardando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t("agenda.save")}</Text>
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
