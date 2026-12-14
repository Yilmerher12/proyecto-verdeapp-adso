import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { abrirArchivo } from "@/api/abrir-archivo";
import { urlDeArchivo } from "@/api/archivos";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ConfirmarSolicitud } from "@/components/ConfirmarSolicitud";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { formatearFecha } from "@/fechas/formato";
import { useTheme } from "@/hooks/use-theme";
import { actualizarSoporte } from "@/solicitudes/api";
import { avisarCambioDeSolicitudes, elegirSoporte } from "@/solicitudes/estado";
import {
  cambiosDeEstado,
  ESTADO_DEL_CAMBIO,
  PRIORIDADES,
  RESPUESTA_MAX_LENGTH,
  type CambioDeEstado,
  type PrioridadSoporte,
  type SoporteItem,
} from "@/solicitudes/reglas";

type Ventana = "responder" | "prioridad" | CambioDeEstado;

// ¿Qué? El detalle de una consulta de soporte, en su propia pantalla: el texto completo, la foto, la respuesta que ya tiene y las
//       acciones del Administrador del Sistema (responder o cambiar la respuesta, marcar en revisión, marcar resuelta, reabrir y cambiar
//       la prioridad), apiladas a ancho completo. Cada acción abre una ventana de confirmación.
// ¿Para qué? Es el menú de acciones de `SoporteTecnico.tsx` de la web. Responder deja la consulta «Resuelta» y le avisa al autor: la
//           ventana lo dice antes de enviar, para que nadie conteste creyendo que solo guarda un borrador.
// ¿Impacto? El backend responde solo «ok», no la consulta: tras un cambio bueno se actualiza la copia local con lo que se acaba de
//           enviar y se avisa a la lista y a la barra (`avisarCambioDeSolicitudes`), que vuelven a pedir sus datos. Si el servidor
//           rechaza, el motivo sale dentro de la ventana y no se pierde lo escrito.
export function DetalleSoporte({ inicial }: { inicial: SoporteItem }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [item, setItem] = useState(inicial);
  const [ventana, setVentana] = useState<Ventana | null>(null);
  const [respuesta, setRespuesta] = useState("");
  const [prioridad, setPrioridad] = useState<PrioridadSoporte>(inicial.prioridad);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const autor = item.nombre_autor;
  const hayFoto = urlDeArchivo(item.url_imagen) !== null;
  const foto = urlDeArchivo(item.url_imagen);
  const estado = t(`solicitudes.estado.${item.estado}`, { defaultValue: item.estado });
  const nivel = t(`solicitudes.prioridad.${item.prioridad}`, { defaultValue: item.prioridad });

  function abrir(cual: Ventana) {
    setError(null);
    setRespuesta(item.respuesta ?? "");
    setPrioridad(item.prioridad);
    setVentana(cual);
  }

  function cerrar() {
    setVentana(null);
    setError(null);
  }

  async function confirmar() {
    if (!ventana) return;
    setEnviando(true);
    setError(null);
    try {
      let siguiente: SoporteItem;
      let mensaje: string;
      if (ventana === "responder") {
        const texto = respuesta.trim();
        await actualizarSoporte(item.id, { respuesta: texto });
        siguiente = {
          ...item,
          respuesta: texto,
          estado: "RESUELTA",
          respondida_at: new Date().toISOString(),
        };
        mensaje = t("solicitudes.detalle.avisos.respuesta");
      } else if (ventana === "prioridad") {
        await actualizarSoporte(item.id, { prioridad });
        siguiente = { ...item, prioridad };
        mensaje = t("solicitudes.detalle.avisos.prioridad");
      } else {
        const nuevo = ESTADO_DEL_CAMBIO[ventana];
        await actualizarSoporte(item.id, { estado: nuevo });
        siguiente = { ...item, estado: nuevo };
        mensaje = t(`solicitudes.detalle.avisos.${ventana}`);
      }
      setItem(siguiente);
      elegirSoporte(siguiente);
      setAviso(mensaje);
      setVentana(null);
      avisarCambioDeSolicitudes(mensaje);
    } catch (fallo) {
      setError(mensajeDeError(fallo, t("solicitudes.detalle.errorDefault"), t));
    } finally {
      setEnviando(false);
    }
  }

  const colorDelEstado =
    item.estado === "RESUELTA"
      ? theme.link
      : item.estado === "EN_REVISION"
        ? theme.text
        : theme.textMuted;
  const colorDePrioridad = item.prioridad === "ALTA" ? theme.error : theme.textMuted;
  const cambios = cambiosDeEstado(item.estado);
  const ventanaDeEstado =
    ventana && ventana !== "responder" && ventana !== "prioridad" ? ventana : null;

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <View style={styles.fila}>
        <View style={[styles.etiqueta, { borderColor: colorDelEstado }]}>
          <Text style={[styles.textoEtiqueta, { color: colorDelEstado }]}>{estado}</Text>
        </View>
        <View style={[styles.etiqueta, { borderColor: colorDePrioridad }]}>
          <Text style={[styles.textoEtiqueta, { color: colorDePrioridad }]}>{nivel}</Text>
        </View>
      </View>
      <Text style={{ color: theme.text, fontWeight: "700", fontSize: 16 }}>
        {t("solicitudes.deAutor", { nombre: autor })}
      </Text>
      <Text style={{ color: theme.textMuted, fontSize: 13 }}>
        {item.nombre_conjunto ?? t("solicitudes.sinConjunto")} · {formatearFecha(item.created_at)}
      </Text>
      <Text selectable style={[styles.texto, { color: theme.text }]}>
        {item.texto}
      </Text>
      {hayFoto ? (
        <>
          <Image
            accessibilityElementsHidden
            source={{ uri: foto ?? undefined }}
            style={[styles.foto, { backgroundColor: theme.inset }]}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => void abrirArchivo(item.url_imagen)}
            style={[styles.verFoto, { borderColor: theme.borderControl }]}
          >
            <SymbolView
              name={{ ios: "photo", android: "image" }}
              size={18}
              tintColor={theme.link}
            />
            <Text style={{ color: theme.link, fontWeight: "600" }}>
              {t("solicitudes.detalle.verFoto")}
            </Text>
          </Pressable>
        </>
      ) : null}
      {item.respuesta ? (
        <View style={[styles.respuesta, { backgroundColor: theme.inset }]}>
          <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: "700" }}>
            {t("solicitudes.detalle.respuestaTitulo", {
              fecha: formatearFecha(item.respondida_at ?? item.created_at),
            })}
          </Text>
          <Text selectable style={{ color: theme.text, fontSize: 15 }}>
            {item.respuesta}
          </Text>
        </View>
      ) : null}
      {aviso ? (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={[styles.aviso, { backgroundColor: theme.inset, color: theme.text }]}
        >
          {aviso}
        </Text>
      ) : null}

      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          onPress={() => abrir("responder")}
          style={[styles.boton, { backgroundColor: theme.accent }]}
        >
          <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
            {t(
              item.respuesta
                ? "solicitudes.detalle.cambiarRespuesta"
                : "solicitudes.detalle.responder",
            )}
          </Text>
        </Pressable>
        {cambios.map((cambio) => (
          <Pressable
            key={cambio}
            accessibilityRole="button"
            onPress={() => abrir(cambio)}
            style={[
              styles.boton,
              styles.secundario,
              { backgroundColor: theme.inset, borderColor: theme.borderControl },
            ]}
          >
            <Text style={[styles.textoBoton, { color: theme.text }]}>
              {t(
                cambio === "revision"
                  ? "solicitudes.detalle.marcarEnRevision"
                  : cambio === "resolver"
                    ? "solicitudes.detalle.marcarResuelta"
                    : "solicitudes.detalle.reabrir",
              )}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => abrir("prioridad")}
          style={[
            styles.boton,
            styles.secundario,
            { backgroundColor: theme.inset, borderColor: theme.borderControl },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.text }]}>
            {t("solicitudes.detalle.cambiarPrioridad")}
          </Text>
        </Pressable>
      </View>

      <ConfirmarSolicitud
        alCancelar={cerrar}
        alConfirmar={() => void confirmar()}
        confirmarDeshabilitado={
          (ventana === "responder" && respuesta.trim() === "") ||
          (ventana === "prioridad" && prioridad === item.prioridad)
        }
        enviando={enviando}
        error={error}
        mensaje={
          ventana === "responder"
            ? t("solicitudes.detalle.confirmar.responderAviso")
            : ventana === "prioridad"
              ? t("solicitudes.detalle.confirmar.prioridadCuerpo", { autor })
              : ventanaDeEstado
                ? t(`solicitudes.detalle.confirmar.${NOMBRE_DE_CAMBIO[ventanaDeEstado]}Cuerpo`, {
                    autor,
                  })
                : undefined
        }
        textoConfirmar={
          ventana === "responder"
            ? t("solicitudes.detalle.confirmar.enviarRespuesta")
            : ventana === "prioridad"
              ? t("solicitudes.detalle.confirmar.prioridadSi")
              : ventanaDeEstado
                ? t(`solicitudes.detalle.confirmar.${NOMBRE_DE_CAMBIO[ventanaDeEstado]}Si`)
                : ""
        }
        titulo={
          ventana === "responder"
            ? t(
                item.respuesta
                  ? "solicitudes.detalle.confirmar.cambiarRespuestaTitulo"
                  : "solicitudes.detalle.confirmar.responderTitulo",
              )
            : ventana === "prioridad"
              ? t("solicitudes.detalle.confirmar.prioridadTitulo")
              : ventanaDeEstado
                ? t(`solicitudes.detalle.confirmar.${NOMBRE_DE_CAMBIO[ventanaDeEstado]}Titulo`)
                : ""
        }
        visible={ventana !== null}
      >
        {ventana === "responder" ? (
          <CampoDeTexto
            alCambiar={setRespuesta}
            etiqueta={t("solicitudes.detalle.confirmar.respuestaEtiqueta")}
            maxLength={RESPUESTA_MAX_LENGTH}
            multiline
            placeholder={t("solicitudes.detalle.confirmar.respuestaEjemplo")}
            valor={respuesta}
          />
        ) : null}
        {ventana === "prioridad" ? (
          <OpcionesDeUna<PrioridadSoporte>
            alElegir={setPrioridad}
            etiqueta={t("solicitudes.detalle.confirmar.prioridadEtiqueta")}
            opciones={PRIORIDADES.map((id) => ({
              id,
              texto: t(`solicitudes.filtros.prioridades.${id}`),
            }))}
            valor={prioridad}
          />
        ) : null}
      </ConfirmarSolicitud>
    </ScrollView>
  );
}

// ¿Qué? El prefijo de los textos de la ventana de cada cambio de estado (`revisionTitulo`, `resolverCuerpo`, `reabrirSi`...).
const NOMBRE_DE_CAMBIO: Record<CambioDeEstado, string> = {
  revision: "revision",
  resolver: "resolver",
  reabrir: "reabrir",
};

const styles = StyleSheet.create({
  contenido: { padding: 16, gap: 12 },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  etiqueta: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  textoEtiqueta: { fontSize: 12, fontWeight: "700" },
  texto: { fontSize: 16, lineHeight: 24 },
  foto: { width: "100%", height: 200, borderRadius: 12 },
  verFoto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  respuesta: { borderRadius: 12, padding: 12, gap: 4 },
  aviso: { borderRadius: 8, padding: 12 },
  acciones: { gap: 10, marginTop: 4 },
  boton: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secundario: { borderWidth: 1 },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
