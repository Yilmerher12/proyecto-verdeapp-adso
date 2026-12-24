import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Archive, ArchiveRestore, Calendar, Trash2 } from "lucide-react-native";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { cambiarEstadoTema, eliminarTema } from "@/agenda/api";
import { avisarCambioDeAgenda } from "@/agenda/estado";
import type { ItemAgenda } from "@/agenda/reglas";
import { Boton } from "@/components/Boton";
import { Chip } from "@/components/Chip";
import { CirculoIcono } from "@/components/CirculoIcono";
import { HojaInferior } from "@/components/HojaInferior";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { VisorDeImagenProvider } from "@/components/VisorDeImagen";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? La hoja inferior de un tema de la agenda: conjunto, fecha y estado, el texto en un recuadro, la foto y, fijos abajo en una sola fila, «Archivar» (o
//       «Volver a por tratar») y «Eliminar tema».
// ¿Para qué? Leer y resolver un tema sin salir de la lista (issue #940). Es un texto corto: no justifica una pantalla entera.
// ¿Impacto? Se abre cuando `tema` no es null. Archivar NO pide confirmación (se recupera con «Deshacer» o desde «Archivadas»);
//           eliminar SÍ. Al terminar bien avisa a la lista y se cierra; si falla, sigue abierta con el motivo. Mientras se guarda no se
//           puede cerrar, para no perder ese motivo. El visor de la foto y la confirmación van DENTRO de la hoja: en iPhone una
//           ventana abierta por fuera quedaría tapada por ella.
export function DetalleTemaAgenda({
  tema,
  idConjunto,
  nombreConjunto,
  alCerrar,
}: {
  tema: ItemAgenda | null;
  idConjunto: string;
  nombreConjunto: string;
  alCerrar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [trabajando, setTrabajando] = useState<"estado" | "eliminar" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { pedirConfirmacion, ventana } = useConfirmar();

  function cerrar() {
    setTrabajando(null);
    setError(null);
    alCerrar();
  }

  // ¿Qué? Corre la petición; si sale bien avisa a la lista y cierra, si falla deja el motivo en la hoja.
  async function ejecutar(accion: "estado" | "eliminar", peticion: () => Promise<void>) {
    setTrabajando(accion);
    setError(null);
    try {
      await peticion();
      cerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("agenda.actionError"), t));
      setTrabajando(null);
    }
  }

  // ¿Qué? Archivar y restaurar son el mismo `PATCH` con el estado nuevo.
  function cambiarEstado(actual: ItemAgenda) {
    const archivado = actual.estado === "ARCHIVADA";
    void ejecutar("estado", async () => {
      await cambiarEstadoTema(idConjunto, actual.id, archivado ? "PENDIENTE" : "ARCHIVADA");
      if (archivado) {
        avisarCambioDeAgenda(t("agenda.restoredToast"), { vista: "pendientes" });
      } else {
        avisarCambioDeAgenda(t("agenda.archivedToast"), { archivado: actual });
      }
    });
  }

  function confirmarEliminar(actual: ItemAgenda) {
    pedirConfirmacion({
      titulo: t("agenda.deleteTitle"),
      mensaje: t("agenda.deleteWarning"),
      confirmar: t("agenda.deleteConfirm"),
      alConfirmar: () =>
        void ejecutar("eliminar", async () => {
          await eliminarTema(idConjunto, actual.id);
          avisarCambioDeAgenda(t("agenda.deletedToast"));
        }),
    });
  }

  const ocupado = trabajando !== null;

  return (
    <HojaInferior
      alCerrar={ocupado ? () => {} : cerrar}
      estiloHoja={styles.hoja}
      visible={tema !== null}
    >
      {tema ? (
        <VisorDeImagenProvider>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido}>
            <View style={styles.encabezado}>
              <CirculoIcono icono={Calendar} fondo={theme.exitoSoft} color={theme.onExitoSoft} />
              <View style={styles.datos}>
                <Text style={[styles.conjunto, { color: theme.text }]}>{nombreConjunto}</Text>
                <Text style={[styles.menor, { color: theme.textMuted }]}>
                  {tema.estado === "ARCHIVADA" && tema.archivado_en
                    ? t("agenda.archivedOn", { fecha: formatearFecha(tema.archivado_en) })
                    : t("agenda.createdOn", { fecha: formatearFecha(tema.created_at) })}
                </Text>
              </View>
              <View>
                {tema.estado === "ARCHIVADA" ? (
                  <Chip icono={Archive} texto={t("agenda.archivedChip")} />
                ) : (
                  <Chip texto={t("agenda.pendingTitle")} tono="aviso" />
                )}
              </View>
            </View>
            <View style={[styles.nota, { backgroundColor: theme.inset }]}>
              <Text selectable style={[styles.texto, { color: theme.text }]}>
                {tema.texto}
              </Text>
            </View>
            <MiniaturaImagen estiloImagen={styles.foto} ruta={tema.url_evidencia} />
          </ScrollView>

          <View style={styles.acciones}>
            {error ? (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {error}
              </Text>
            ) : null}
            <View style={styles.botones}>
              <Boton
                alPresionar={() => cambiarEstado(tema)}
                cargando={trabajando === "estado"}
                deshabilitado={ocupado}
                etiqueta={t(tema.estado === "ARCHIVADA" ? "agenda.restore" : "agenda.archive")}
                icono={tema.estado === "ARCHIVADA" ? ArchiveRestore : Archive}
                estilo={[styles.boton, tema.estado === "ARCHIVADA" && styles.restaurar]}
                variante="secundario"
              />
              <Boton
                alPresionar={() => confirmarEliminar(tema)}
                cargando={trabajando === "eliminar"}
                deshabilitado={ocupado}
                accesibilidad={t("agenda.delete")}
                etiqueta={t("agenda.deleteShort")}
                icono={Trash2}
                estilo={styles.boton}
                variante="peligro"
              />
            </View>
          </View>
          {ventana}
        </VisorDeImagenProvider>
      ) : null}
    </HojaInferior>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingHorizontal: 16, paddingBottom: 32 },
  scroll: { flexShrink: 1 },
  contenido: { gap: 12 },
  menor: { fontSize: 12 },
  encabezado: { flexDirection: "row", alignItems: "center", gap: 12 },
  datos: { flex: 1 },
  conjunto: { fontSize: 15, fontWeight: "700" },
  nota: { borderRadius: 16, padding: 16 },
  foto: { aspectRatio: 16 / 9 },
  texto: { fontSize: 16, lineHeight: 24 },
  acciones: { gap: 12, paddingTop: 16 },
  botones: { flexDirection: "row", gap: 12 },
  boton: { flex: 1, paddingHorizontal: 8 },
  // «Volver a por tratar» no cabe en media fila: solo entonces su botón se lleva más ancho.
  restaurar: { flex: 1.6 },
});
