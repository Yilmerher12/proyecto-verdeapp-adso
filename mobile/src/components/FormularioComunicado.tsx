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

import { api } from "@/api/cliente";
import { mensajeDeError } from "@/api/mensaje-de-error";
import type { ConjuntoAdministrado } from "@/admin-conjunto/cobertura";
import type { ComunicadoAdmin } from "@/comunicados/admin";
import type { TipoComunicado } from "@/comunicados/organizar";
import {
  COMUNICADO_TEXTO_MAX_LENGTH,
  DESTINATARIOS,
  TIPOS_FORMULARIO,
  expiracionComoInstante,
  estaVencido,
  expiracionSugerida,
  motivoFecha,
  rangoFechas,
  type DestinatariosComunicado,
} from "@/comunicados/reglas";
import { CampoDeFecha } from "@/components/CampoDeFecha";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { formatearDiaMes } from "@/fechas/formato";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El formulario de un comunicado: conjunto, destinatarios, tipo, fecha del evento (solo Convocatoria), mensaje, imagen opcional y
//       fecha de expiración opcional. Para publicar uno nuevo envía `POST /api/v1/comunicados`; con `comunicado` es el de EDITAR y envía
//       `PATCH /api/v1/comunicados/{id}`.
// ¿Para qué? Es el formulario de `AdminConjuntoComunicadosPage.tsx` de la web, en pantalla completa (sección 4 del prototipo). Primero
//           QUIÉN lo recibe, luego QUÉ dice y al final CUÁNDO.
// ¿Impacto? Con un solo conjunto no hay selector (queda elegido). La expiración es opcional: vacía, el backend usa la sugerida, que aquí
//           se muestra debajo («Expira: sugerida 7 dic») y cambia sola con el tipo y la fecha del evento; es solo informativa. Si el
//           envío falla, no se pierde nada de lo escrito ni la imagen. Solo se adjuntan imágenes (los documentos son otra tarjeta).
//           Al editar, el conjunto y los destinatarios se ven apagados (el backend no deja cambiarlos). Un comunicado vencido trae su
//           fecha pasada: hay que elegir una nueva para guardarlo, y entonces vuelve a «Vigentes», igual que en la web.
export function FormularioComunicado({
  conjuntos,
  comunicado,
  alCancelar,
  alPublicado,
}: {
  conjuntos: ConjuntoAdministrado[];
  comunicado?: ComunicadoAdmin;
  alCancelar: () => void;
  alPublicado: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "comunicados.admin";
  const imagen = useImagenAdjunta();
  const editando = !!comunicado;
  const [idConjunto, setIdConjunto] = useState(conjuntos[0]?.id_conjunto_residencial ?? "");
  const [destinatarios, setDestinatarios] = useState<DestinatariosComunicado>(
    comunicado?.destinatarios ?? "AMBOS",
  );
  const [tipo, setTipo] = useState<TipoComunicado>(comunicado?.tipo ?? "INFORMATIVO");
  const [fechaEvento, setFechaEvento] = useState(comunicado?.fecha_evento ?? "");
  const [fechaExpiracion, setFechaExpiracion] = useState(
    comunicado?.fecha_expiracion.slice(0, 10) ?? "",
  );
  const [texto, setTexto] = useState(comunicado?.texto ?? "");
  const [imagenActual, setImagenActual] = useState(comunicado?.url_adjunto ?? "");
  const vencido = !!comunicado && estaVencido(comunicado.fecha_expiracion);
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rango = rangoFechas();
  const esConvocatoria = tipo === "CONVOCATORIA";
  const sugerida = expiracionSugerida(tipo, esConvocatoria ? fechaEvento : "");
  const motivo = (fecha: string) => {
    const m = motivoFecha(fecha);
    return m ? t(`${k}.validation.${m}`, { dias: 365 }) : undefined;
  };
  const errores = {
    texto: texto.trim() ? undefined : t(`${k}.validation.textoRequerido`),
    evento: esConvocatoria
      ? fechaEvento
        ? motivo(fechaEvento)
        : t(`${k}.validation.fechaEventoRequerida`)
      : undefined,
    expiracion: motivo(fechaExpiracion),
  };

  async function guardar() {
    setIntento(true);
    if (errores.texto || errores.evento || errores.expiracion) return;
    setEnviando(true);
    setError(null);
    try {
      const datos = {
        tipo,
        texto: texto.trim(),
        url_adjunto: imagen.url || imagenActual || null,
        fecha_evento: esConvocatoria ? fechaEvento : null,
        fecha_expiracion: expiracionComoInstante(fechaExpiracion),
      };
      if (comunicado) {
        await api.patch(`/api/v1/comunicados/${comunicado.id_comunicado}`, datos);
      } else {
        await api.post("/api/v1/comunicados", {
          ...datos,
          id_conjunto_residencial: idConjunto,
          destinatarios,
        });
      }
      AccessibilityInfo.announceForAccessibility(
        t(`${k}.${editando ? "actualizado" : "publicado"}`),
      );
      alPublicado();
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.${editando ? "updateError" : "publishError"}`), t));
      setEnviando(false);
    }
  }

  if (!editando && conjuntos.length === 0) {
    return <Text style={{ color: theme.textMuted }}>{t(`${k}.noConjuntos`)}</Text>;
  }

  return (
    <View style={styles.formulario}>
      {comunicado ? (
        <View style={styles.fijo}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
            {t(`${k}.fields.conjunto`)}
          </Text>
          <Text style={{ color: theme.text }}>{comunicado.nombre_conjunto}</Text>
        </View>
      ) : (
        <SelectorConjunto
          activo={idConjunto}
          conjuntos={conjuntos.map((c) => ({
            id: c.id_conjunto_residencial,
            nombre: c.nombre_conjunto,
          }))}
          etiqueta={t(`${k}.fields.conjunto`)}
          onCambiar={setIdConjunto}
        />
      )}
      <OpcionesDeUna
        deshabilitado={editando}
        alElegir={setDestinatarios}
        etiqueta={t(`${k}.fields.destinatarios`)}
        opciones={DESTINATARIOS.map((id) => ({ id, texto: t(`comunicados.destinatarios.${id}`) }))}
        valor={destinatarios}
      />
      {editando ? (
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.noEditable`)}</Text>
      ) : null}
      <OpcionesDeUna
        alElegir={setTipo}
        etiqueta={t(`${k}.fields.tipo`)}
        opciones={TIPOS_FORMULARIO.map((id) => ({ id, texto: t(`comunicados.tipos.${id}`) }))}
        valor={tipo}
      />
      {esConvocatoria ? (
        <CampoDeFecha
          alCambiar={setFechaEvento}
          error={intento ? errores.evento : undefined}
          etiqueta={t(`${k}.fields.fechaEvento`)}
          maximo={rango.max}
          minimo={rango.min}
          valor={fechaEvento}
        />
      ) : null}
      <CampoDeTexto
        alCambiar={(valor) => {
          setTexto(valor);
          setError(null);
        }}
        ayuda={`${texto.length}/${COMUNICADO_TEXTO_MAX_LENGTH}`}
        error={intento ? errores.texto : undefined}
        etiqueta={t(`${k}.fields.texto`)}
        maxLength={COMUNICADO_TEXTO_MAX_LENGTH}
        multiline
        valor={texto}
      />
      {imagenActual && !imagen.url ? (
        <View style={styles.fijo}>
          <Text style={{ color: theme.text, fontSize: 14, fontWeight: "700" }}>
            {t(`${k}.fields.urlAdjunto`)}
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
        <ImagenAdjunta etiqueta={t(`${k}.fields.urlAdjunto`)} imagen={imagen} />
      )}
      <CampoDeFecha
        alCambiar={setFechaExpiracion}
        ayuda={
          vencido && motivo(fechaExpiracion)
            ? t(`${k}.venciHint`)
            : fechaExpiracion
              ? t(`${k}.fields.fechaExpiracionHint`)
              : sugerida
                ? t(`${k}.expiraSugerida`, { fecha: formatearDiaMes(sugerida) })
                : t(`${k}.fields.fechaExpiracionHint`)
        }
        error={intento ? errores.expiracion : undefined}
        etiqueta={t(`${k}.fields.fechaExpiracion`)}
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
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  fijo: { gap: 4 },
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
