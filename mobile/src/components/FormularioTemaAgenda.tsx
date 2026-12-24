import { useState } from "react";
import { AccessibilityInfo, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { crearTema } from "@/agenda/api";
import { AGENDA_TEXTO_MAX_LENGTH } from "@/agenda/reglas";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import { BotonesFijos } from "@/components/BotonesFijos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { Tarjeta } from "@/components/Tarjeta";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useSalirConCambios } from "@/hooks/use-salir-con-cambios";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El formulario para agregar un tema a la agenda: el texto (obligatorio, de hasta 1000 caracteres) y una foto de soporte opcional.
// ¿Para qué? Es el formulario en pantalla completa de la sección 5 del prototipo (en la web es un recuadro dentro de la lista). La foto se
//           sube en cuanto se elige a `POST /uploads/adjunto` y el tema se guarda con su dirección (`url_evidencia`), como en la web.
// ¿Impacto? Va en una sola tarjeta, con «Cancelar» y «Guardar tema» fijos abajo (issue #941). «Guardar tema» está apagado sin texto,
//           mientras sube la foto o mientras guarda. Salir con texto o foto pregunta antes. Si el guardado falla se queda el motivo y no
//           se pierde nada.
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
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // La pantalla puede seguir montada al salir: si no se vacía, lo descartado volvería a aparecer.
  function vaciar() {
    setTexto("");
    setError(null);
    setGuardando(false);
    imagen.limpiar();
  }

  const cambiado = !!texto.trim() || !!imagen.url || imagen.subiendo;
  const { salir, elementos } = useSalirConCambios(cambiado, () => {
    vaciar();
    alCancelar();
  });

  async function guardar() {
    setGuardando(true);
    setError(null);
    try {
      await crearTema(idConjunto, { texto: texto.trim(), url_evidencia: imagen.url || null });
      AccessibilityInfo.announceForAccessibility(t("agenda.createdToast"));
      vaciar();
      alGuardado();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("agenda.errorDefault"), t));
      setGuardando(false);
    }
  }

  return (
    <>
      {elementos}
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <Tarjeta estilo={styles.tarjeta}>
          <Text style={{ color: theme.textMuted }}>{nombreConjunto}</Text>
          <CampoDeTexto
            alCambiar={(valor) => {
              setTexto(valor);
              setError(null);
            }}
            ayuda={`${texto.length}/${AGENDA_TEXTO_MAX_LENGTH}`}
            etiqueta={t("agenda.textLabel")}
            maxLength={AGENDA_TEXTO_MAX_LENGTH}
            multiline
            placeholder={t("agenda.textPlaceholder")}
            valor={texto}
          />
          <ImagenAdjunta etiqueta={t("agenda.evidenceLabel")} imagen={imagen} />
        </Tarjeta>

        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
      </ScrollDeFormulario>

      <BotonesFijos>
        <Boton
          alPresionar={salir}
          deshabilitado={guardando}
          estilo={styles.boton}
          etiqueta={t("common.cancel")}
          variante="secundario"
        />
        <Boton
          alPresionar={() => void guardar()}
          cargando={guardando}
          deshabilitado={!texto.trim() || imagen.subiendo}
          estilo={styles.boton}
          etiqueta={t("agenda.save")}
        />
      </BotonesFijos>
    </>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  tarjeta: { gap: 16 },
  boton: { flex: 1, paddingHorizontal: 8 },
});
