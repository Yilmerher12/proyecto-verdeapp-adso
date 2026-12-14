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

import { mensajeDeError } from "@/api/mensaje-de-error";
import { BuscadorDeConjuntos, type ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { CampoDeFecha } from "@/components/CampoDeFecha";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { expiracionComoInstante, motivoFecha, rangoFechas } from "@/comunicados/reglas";
import { formatearDiaMes } from "@/fechas/formato";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";
import { crearNovedad, editarNovedad } from "@/novedades/admin";
import {
  ALCANCES,
  ENLACE_MAX_LENGTH,
  NOVEDAD_TEXTO_MAX_LENGTH,
  expiracionSugeridaNovedad,
  videoValido,
  type AlcanceNovedad,
  type NovedadAdmin,
} from "@/novedades/reglas";

type Destino = "TODOS" | "ELEGIR";

// ¿Qué? El formulario de una novedad: a quién va (rol), a qué conjuntos (todos o los que se elijan con el buscador), el mensaje, una
//       imagen opcional, un video de YouTube opcional y la fecha de expiración opcional. Para publicar envía `POST /api/v1/novedades`;
//       con `novedad` es el de EDITAR y envía `PATCH /api/v1/novedades/{id}`.
// ¿Para qué? Es el formulario de `AdminNovedadesPage.tsx` de la web, en pantalla completa (sección 6 del prototipo). Primero QUIÉN la
//           recibe, luego QUÉ dice y al final CUÁNDO. No hay título: ni la web ni el backend lo tienen, solo el mensaje.
// ¿Impacto? «Todos los conjuntos» manda la lista vacía y avisa que es un aviso masivo; «Elegir conjuntos» exige al menos uno. La expiración
//           vacía la calcula el backend (30 días) y aquí se muestra como «Expira: sugerida …». Si el envío falla no se pierde nada de lo
//           escrito. Solo se adjuntan imágenes (los PDF son otra tarjeta). Al editar, el rol y los conjuntos se ven apagados: el backend
//           solo deja cambiar el texto, el adjunto, el video y la fecha.
export function FormularioNovedad({
  novedad,
  alCancelar,
  alGuardado,
}: {
  novedad?: NovedadAdmin;
  alCancelar: () => void;
  alGuardado: (guardada: NovedadAdmin) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "novedades.admin.form";
  const imagen = useImagenAdjunta();
  const editando = !!novedad;
  const [alcance, setAlcance] = useState<AlcanceNovedad>(novedad?.alcance ?? "TODOS");
  const [destino, setDestino] = useState<Destino>(
    novedad && novedad.conjuntos.length > 0 ? "ELEGIR" : "TODOS",
  );
  const [elegidos, setElegidos] = useState<ConjuntoBuscado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [texto, setTexto] = useState(novedad?.texto ?? "");
  const [video, setVideo] = useState(novedad?.url_video ?? "");
  const [imagenActual, setImagenActual] = useState(novedad?.url_adjunto ?? "");
  const [fechaExpiracion, setFechaExpiracion] = useState(
    novedad?.fecha_expiracion.slice(0, 10) ?? "",
  );
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rango = rangoFechas();
  const motivo = (fecha: string) => {
    const m = motivoFecha(fecha);
    return m ? t(`comunicados.admin.validation.${m}`, { dias: 365 }) : undefined;
  };
  const errores = {
    texto: texto.trim() ? undefined : t(`${k}.validacion.textoRequerido`),
    conjuntos:
      !editando && destino === "ELEGIR" && elegidos.length === 0
        ? t(`${k}.validacion.conjuntoRequerido`)
        : undefined,
    video: videoValido(video) ? undefined : t(`${k}.validacion.videoNoYoutube`),
    expiracion: motivo(fechaExpiracion),
  };

  async function guardar() {
    setIntento(true);
    if (errores.texto || errores.conjuntos || errores.video || errores.expiracion) return;
    setEnviando(true);
    setError(null);
    try {
      const comunes = {
        texto: texto.trim(),
        url_adjunto: imagen.url || imagenActual || null,
        url_video: video.trim() || null,
        fecha_expiracion: expiracionComoInstante(fechaExpiracion),
      };
      const guardada = novedad
        ? await editarNovedad(novedad.id_novedad, comunes)
        : await crearNovedad({
            ...comunes,
            alcance,
            conjuntos: destino === "ELEGIR" ? elegidos.map((c) => c.id_conjunto_residencial) : [],
          });
      AccessibilityInfo.announceForAccessibility(
        t(`${k}.${editando ? "actualizada" : "publicada"}`),
      );
      alGuardado(guardada);
    } catch (fallo) {
      setError(
        mensajeDeError(fallo, t(`${k}.${editando ? "actualizarError" : "publicarError"}`), t),
      );
      setEnviando(false);
    }
  }

  const sugerida = expiracionSugeridaNovedad();

  return (
    <View style={styles.formulario}>
      <OpcionesDeUna
        alElegir={setAlcance}
        deshabilitado={editando}
        etiqueta={t(`${k}.campos.alcance`)}
        opciones={ALCANCES.map((id) => ({ id, texto: t(`novedades.alcances.${id}`) }))}
        valor={alcance}
      />
      <OpcionesDeUna
        alElegir={setDestino}
        deshabilitado={editando}
        etiqueta={t(`${k}.campos.destino`)}
        opciones={[
          { id: "TODOS", texto: t(`${k}.destinoTodos`) },
          { id: "ELEGIR", texto: t(`${k}.destinoElegir`) },
        ]}
        valor={destino}
      />
      {editando ? (
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.noEditableAlcance`)}</Text>
      ) : null}
      {!editando && destino === "TODOS" ? (
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.avisoMasivo`)}</Text>
      ) : null}
      {!editando && destino === "ELEGIR" ? (
        <View style={styles.fijo}>
          {elegidos.length > 0 ? (
            <Text style={{ color: theme.text }}>
              {elegidos.map((c) => c.nombre_conjunto).join(" · ")}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => setBuscando(true)}
            style={[styles.elegir, { borderColor: theme.borderControl }]}
          >
            <Text style={{ color: theme.link, fontWeight: "600" }}>
              {elegidos.length > 0 ? t(`${k}.cambiarElegidos`) : t(`${k}.elegirBoton`)}
            </Text>
          </Pressable>
          {intento && errores.conjuntos ? (
            <Text accessibilityRole="alert" style={{ color: theme.error, fontSize: 13 }}>
              {errores.conjuntos}
            </Text>
          ) : null}
        </View>
      ) : null}
      <CampoDeTexto
        alCambiar={(valor) => {
          setTexto(valor);
          setError(null);
        }}
        ayuda={`${texto.length}/${NOVEDAD_TEXTO_MAX_LENGTH}`}
        error={intento ? errores.texto : undefined}
        etiqueta={t(`${k}.campos.texto`)}
        maxLength={NOVEDAD_TEXTO_MAX_LENGTH}
        multiline
        valor={texto}
      />
      {imagenActual && !imagen.url ? (
        <View style={styles.fijo}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
            {t(`${k}.campos.imagen`)}
          </Text>
          <Text style={{ color: theme.textMuted }}>{t(`${k}.imagenActual`)}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setImagenActual("")}
            style={styles.quitar}
          >
            <Text style={{ color: theme.error, fontWeight: "600" }}>
              {t("soporte.imagen.quitar")}
            </Text>
          </Pressable>
        </View>
      ) : (
        <ImagenAdjunta etiqueta={t(`${k}.campos.imagen`)} imagen={imagen} />
      )}
      <CampoDeTexto
        alCambiar={(valor) => {
          setVideo(valor);
          setError(null);
        }}
        error={intento ? errores.video : undefined}
        keyboardType="url"
        etiqueta={t(`${k}.campos.video`)}
        maxLength={ENLACE_MAX_LENGTH}
        placeholder="https://youtu.be/..."
        valor={video}
      />
      <CampoDeFecha
        alCambiar={setFechaExpiracion}
        ayuda={
          fechaExpiracion
            ? t(`${k}.campos.expiracionAyuda`)
            : t(`${k}.expiraSugerida`, { fecha: formatearDiaMes(sugerida) })
        }
        error={intento ? errores.expiracion : undefined}
        etiqueta={t(`${k}.campos.expiracion`)}
        limpiable
        maximo={rango.max}
        minimo={rango.min}
        valor={fechaExpiracion}
      />

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          disabled={enviando}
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
          accessibilityState={{ disabled: enviando || imagen.subiendo, busy: enviando }}
          disabled={enviando || imagen.subiendo}
          onPress={() => void guardar()}
          style={[
            styles.boton,
            { backgroundColor: theme.accent, opacity: enviando || imagen.subiendo ? 0.5 : 1 },
          ]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>
              {t(`${k}.${editando ? "guardar" : "publicar"}`)}
            </Text>
          )}
        </Pressable>
      </View>

      <BuscadorDeConjuntos
        alAceptar={setElegidos}
        alCerrar={() => setBuscando(false)}
        elegidos={elegidos}
        multiple
        visible={buscando}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  fijo: { gap: 8 },
  elegir: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  quitar: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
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
