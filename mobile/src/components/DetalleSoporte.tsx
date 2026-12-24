import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { AvisoExito } from "@/components/AvisoExito";
import { BotonesFijos } from "@/components/BotonesFijos";
import { Boton } from "@/components/Boton";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Desvanecido } from "@/components/Desvanecido";
import { MiniaturaImagen } from "@/components/MiniaturaImagen";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Espacios, Radios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import { useAvisoTemporal } from "@/hooks/use-aviso-temporal";
import { useTheme } from "@/hooks/use-theme";
import { actualizarSoporte } from "@/solicitudes/api";
import { avisarCambioDeSolicitudes, elegirSoporte } from "@/solicitudes/estado";
import {
  cambiosDeEstado,
  ESTADO_DEL_CAMBIO,
  PRIORIDADES,
  RESPUESTA_MAX_LENGTH,
  type EstadoSoporte,
  type PrioridadSoporte,
  type SoporteItem,
} from "@/solicitudes/reglas";

// ¿Qué? El detalle de una consulta: estado y prioridad arriba (dos campos que abren una lista), lo que escribió la persona
//       (izquierda, gris), la respuesta enviada (derecha, verde) y el campo para responder fijo abajo (issue #924).
// ¿Para qué? Atender sin ventanas una sobre otra: se escribe en la misma pantalla.
// ¿Impacto? La prioridad se guarda al elegirla. El estado y la respuesta avisan al autor (lo hace el backend), así que
//           preguntan antes. Mientras se guarda, los campos quedan apagados.
export function DetalleSoporte({ inicial }: { inicial: SoporteItem }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [item, setItem] = useState(inicial);
  const [respuesta, setRespuesta] = useState("");
  const [editando, setEditando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useAvisoTemporal();
  const { pedirConfirmacion, ventana } = useConfirmar();
  const autor = item.nombre_autor;
  const escribiendo = !item.respuesta || editando;

  async function guardar(
    cambios: Parameters<typeof actualizarSoporte>[1],
    siguiente: SoporteItem,
    mensaje: string,
  ) {
    setEnviando(true);
    setError(null);
    setAviso(null);
    try {
      await actualizarSoporte(item.id, cambios);
      setItem(siguiente);
      elegirSoporte(siguiente);
      setAviso(mensaje);
      // Sin mensaje: el aviso sale solo aquí, donde se hizo el cambio.
      avisarCambioDeSolicitudes();
      if (cambios.respuesta) {
        setRespuesta("");
        setEditando(false);
      }
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("solicitudes.detalle.errorDefault"), t));
    } finally {
      setEnviando(false);
    }
  }

  function elegirEstado(nuevo: EstadoSoporte) {
    const cambio = cambiosDeEstado(item.estado).find((c) => ESTADO_DEL_CAMBIO[c] === nuevo);
    if (!cambio) return;
    pedirConfirmacion({
      titulo: t(`solicitudes.detalle.confirmar.${cambio}Titulo`),
      mensaje: t(`solicitudes.detalle.confirmar.${cambio}Cuerpo`, { autor }),
      confirmar: t(`solicitudes.detalle.confirmar.${cambio}Si`),
      alConfirmar: () =>
        void guardar(
          { estado: nuevo },
          { ...item, estado: nuevo },
          t(`solicitudes.detalle.avisos.${cambio}`),
        ),
    });
  }

  function elegirPrioridad(prioridad: PrioridadSoporte) {
    if (prioridad === item.prioridad) return;
    void guardar({ prioridad }, { ...item, prioridad }, t("solicitudes.detalle.avisos.prioridad"));
  }

  function enviarRespuesta() {
    const texto = respuesta.trim();
    pedirConfirmacion({
      titulo: t("solicitudes.detalle.confirmar.enviarTitulo"),
      mensaje: t("solicitudes.detalle.confirmar.responderAviso"),
      confirmar: t("solicitudes.detalle.confirmar.enviarRespuesta"),
      alConfirmar: () =>
        void guardar(
          { respuesta: texto },
          {
            ...item,
            respuesta: texto,
            estado: "RESUELTA",
            respondida_at: new Date().toISOString(),
          },
          t("solicitudes.detalle.avisos.respuesta"),
        ),
    });
  }

  const estados = [item.estado, ...cambiosDeEstado(item.estado).map((c) => ESTADO_DEL_CAMBIO[c])];

  return (
    <>
      <ScrollDeFormulario contentContainerStyle={styles.contenido}>
        <View style={styles.campos}>
          <View style={styles.campo}>
            <SelectorConjunto
              activo={item.estado}
              conjuntos={estados.map((id) => ({ id, nombre: t(`solicitudes.estado.${id}`) }))}
              deshabilitado={enviando}
              etiqueta={t("solicitudes.filtros.estado")}
              onCambiar={(id) => elegirEstado(id as EstadoSoporte)}
              sinBuscador
              textos={{ elegir: t("solicitudes.filtros.estado"), buscar: "", sinResultados: "" }}
            />
          </View>
          <View style={styles.campo}>
            <SelectorConjunto
              activo={item.prioridad}
              conjuntos={PRIORIDADES.map((id) => ({
                id,
                nombre: t(`solicitudes.prioridad.${id}`),
              }))}
              deshabilitado={enviando}
              etiqueta={t("solicitudes.filtros.prioridad")}
              onCambiar={(id) => elegirPrioridad(id as PrioridadSoporte)}
              sinBuscador
              textos={{ elegir: t("solicitudes.filtros.prioridad"), buscar: "", sinResultados: "" }}
            />
          </View>
        </View>
        <View style={[styles.mensaje, styles.suyo, { backgroundColor: theme.card }]}>
          <Text style={[styles.autor, { color: theme.textMuted }]}>
            {autor} · {formatearFecha(item.created_at)}
          </Text>
          <Text style={[styles.autor, { color: theme.textMuted }]}>
            {item.nombre_conjunto || t("solicitudes.sinConjunto")}
          </Text>
          <Text selectable style={[styles.texto, { color: theme.text }]}>
            {item.texto}
          </Text>
          <MiniaturaImagen ruta={item.url_imagen} />
        </View>
        {item.respuesta ? (
          <View style={[styles.mensaje, styles.mio, { backgroundColor: theme.secundario }]}>
            <Text style={[styles.autor, { color: theme.textMuted }]}>
              {t("solicitudes.detalle.respuestaTitulo", {
                fecha: formatearFecha(item.respondida_at ?? item.created_at),
              })}
            </Text>
            <Text selectable style={[styles.texto, { color: theme.text }]}>
              {item.respuesta}
            </Text>
            {editando ? null : (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setRespuesta(item.respuesta ?? "");
                  setEditando(true);
                }}
                style={styles.enlace}
              >
                <Text style={{ color: theme.link, fontWeight: "700" }}>
                  {t("solicitudes.detalle.cambiarRespuesta")}
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <Text style={{ color: theme.textMuted }}>{t("solicitudes.detalle.sinRespuesta")}</Text>
        )}
        {aviso ? (
          <Desvanecido>
            <AvisoExito texto={aviso} />
          </Desvanecido>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
      </ScrollDeFormulario>
      {escribiendo ? (
        <Desvanecido>
          <BotonesFijos>
            <View style={styles.redactar}>
              <CampoDeTexto
                alCambiar={setRespuesta}
                editable={!enviando}
                etiqueta={t("solicitudes.detalle.confirmar.respuestaEtiqueta")}
                maxLength={RESPUESTA_MAX_LENGTH}
                multiline
                placeholder={t("solicitudes.detalle.confirmar.respuestaEjemplo")}
                valor={respuesta}
              />
              <View style={styles.botones}>
                {editando ? (
                  <Boton
                    alPresionar={() => {
                      setEditando(false);
                      setRespuesta("");
                    }}
                    deshabilitado={enviando}
                    estilo={styles.campo}
                    etiqueta={t("common.cancel")}
                    variante="secundario"
                  />
                ) : null}
                <Boton
                  alPresionar={enviarRespuesta}
                  cargando={enviando}
                  // Vacía, o igual a la ya enviada: no hay nada que enviar.
                  deshabilitado={["", item.respuesta?.trim()].includes(respuesta.trim())}
                  estilo={styles.campo}
                  etiqueta={t("solicitudes.detalle.confirmar.enviarRespuesta")}
                />
              </View>
            </View>
          </BotonesFijos>
        </Desvanecido>
      ) : null}
      {ventana}
    </>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  campos: { flexDirection: "row", gap: Espacios.s },
  campo: { flex: 1 },
  mensaje: { borderRadius: Radios.tarjeta, padding: Espacios.m, gap: Espacios.xs },
  suyo: { marginRight: Espacios.xl },
  mio: { marginLeft: Espacios.xl },
  autor: { fontSize: 12, fontWeight: "700" },
  texto: { fontSize: 15, lineHeight: 22 },
  enlace: { minHeight: 44, justifyContent: "center" },
  redactar: { flex: 1, gap: Espacios.s },
  botones: { flexDirection: "row", gap: Espacios.s },
});
