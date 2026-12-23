import { Modal, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { etiquetaDeTema } from "@/auditoria/temas";
import { Boton } from "@/components/Boton";
import { textoDeProgreso } from "@/api/subida";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La ventana «¿Enviar esta auditoría?»: dice qué se va a calificar (tema, nivel y conjunto), avisa que no se podrá editar y,
//       al confirmar, muestra el progreso de la subida con «Subiendo las fotos…».
// ¿Para qué? Es el paso 6 del prototipo del Reciclador (sección 4.2): una auditoría enviada no se edita ni se borra, así que se
//           confirma antes. Si el envío falla, el motivo sale aquí y el mismo botón deja reintentar; la ventana no se cierra sola.
// ¿Impacto? `datos` en `null` = ventana cerrada. Mientras sube, los dos botones se apagan para no enviar dos veces ni cerrar a
//           media subida. El progreso y el error se anuncian a los lectores de pantalla. Los botones miden 48 px.
export function ConfirmarAuditoria({
  datos,
  enviando,
  progreso,
  error,
  alCancelar,
  alConfirmar,
}: {
  datos: { tema: string; nivel: string; conjunto: string } | null;
  enviando: boolean;
  progreso: number | null;
  error: string | null;
  alCancelar: () => void;
  alConfirmar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Modal transparent animationType="fade" visible={datos !== null} onRequestClose={alCancelar}>
      <View accessibilityViewIsModal style={styles.fondo}>
        <View style={[styles.ventana, { backgroundColor: theme.panel }]}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t("auditorias.form.confirmTitulo")}
          </Text>
          <Text style={{ color: theme.text }}>
            {t("auditorias.form.confirmDescripcion", {
              tema: datos ? etiquetaDeTema(datos.tema) : "",
              nivel: datos?.nivel ?? "",
              conjunto: datos?.conjunto ?? "",
            })}
          </Text>
          <Text style={{ color: theme.error, fontWeight: "600" }}>
            {t("auditorias.form.irreversible")}
          </Text>
          {enviando ? (
            <View accessibilityRole="progressbar" accessibilityLiveRegion="polite">
              <Text style={{ color: theme.text, fontWeight: "600" }}>
                {textoDeProgreso(progreso, t)}
              </Text>
              <Text style={{ color: theme.textMuted }}>{t("auditorias.form.subiendoFotos")}</Text>
            </View>
          ) : null}
          {error ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {error}
            </Text>
          ) : null}
          <Boton
            alPresionar={alConfirmar}
            cargando={enviando}
            etiqueta={error ? t("estados.reintentar") : t("auditorias.form.submit")}
          />
          <Boton
            alPresionar={alCancelar}
            deshabilitado={enviando}
            etiqueta={t("common.cancel")}
            variante="secundario"
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 24 },
  ventana: { borderRadius: 16, padding: 20, gap: 12 },
  titulo: { fontSize: 18, fontWeight: "700" },
});
