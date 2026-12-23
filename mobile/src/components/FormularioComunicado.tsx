import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { AccessibilityInfo, BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react-native";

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
import { Boton } from "@/components/Boton";
import { CampoDeFecha } from "@/components/CampoDeFecha";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Espacios } from "@/constants/theme";
import { formatearDiaMes } from "@/fechas/formato";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? El formulario de un comunicado: conjunto, destinatarios, tipo, fecha del evento (solo Convocatoria), mensaje, imagen opcional y
//       fecha de expiración opcional. Para publicar uno nuevo envía `POST /api/v1/comunicados`; con `comunicado` es el de EDITAR y envía
//       `PATCH /api/v1/comunicados/{id}`.
// ¿Para qué? Es el formulario de `AdminConjuntoComunicadosPage.tsx` de la web, en pantalla completa y en tres tarjetas: destinatarios,
//           contenido, y adjuntos y vencimiento (issue #904). «Para» y el tipo son listas que suben desde abajo, no burbujas. «Cancelar»
//           y «Publicar» quedan fijos abajo, y «Publicar» está apagado mientras falte un obligatorio o suba la foto.
// ¿Impacto? Con un solo conjunto no hay selector (queda elegido). La expiración es opcional: vacía, el backend usa la sugerida, que aquí
//           se muestra debajo («Expira: sugerida 7 dic») y cambia sola con el tipo y la fecha del evento; es solo informativa. Si el
//           envío falla, no se pierde nada de lo escrito ni la imagen. Solo se adjuntan imágenes (los documentos son otra tarjeta).
//           Al editar, el conjunto y los destinatarios se ven como texto (el backend no deja cambiarlos). Un comunicado vencido trae su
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
  const [tocados, setTocados] = useState({ texto: false, evento: false });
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

  const incompleto = !!(errores.texto || errores.evento || errores.expiracion);

  // ¿Qué? Salir con algo cambiado («Cancelar», la flecha o el botón atrás del teléfono) pregunta antes de descartarlo (issue #904).
  // ¿Impacto? Esta pantalla es una pestaña oculta y no una pila, así que `usePreventRemove` no se dispara: las tres salidas pasan por
  //           `salir`. Tocar otra pestaña de la barra de abajo NO pregunta.
  const { pedirConfirmacion, ventana } = useConfirmar();
  const [inicial] = useState({
    idConjunto,
    destinatarios,
    tipo,
    fechaEvento,
    fechaExpiracion,
    texto,
    imagenActual,
  });
  const cambiado =
    idConjunto !== inicial.idConjunto ||
    destinatarios !== inicial.destinatarios ||
    tipo !== inicial.tipo ||
    fechaEvento !== inicial.fechaEvento ||
    fechaExpiracion !== inicial.fechaExpiracion ||
    texto !== inicial.texto ||
    imagenActual !== inicial.imagenActual ||
    !!imagen.url ||
    imagen.subiendo;
  function salir() {
    if (!cambiado) return alCancelar();
    pedirConfirmacion({
      titulo: t(`${k}.descartar.titulo`),
      mensaje: t(`${k}.descartar.mensaje`),
      confirmar: t(`${k}.descartar.si`),
      cancelar: t(`${k}.descartar.no`),
      color: "rojo",
      alConfirmar: alCancelar,
    });
  }
  useEffect(() => {
    const atras = BackHandler.addEventListener("hardwareBackPress", () => {
      salir();
      return true;
    });
    return () => atras.remove();
  });

  async function guardar() {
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
    return <Text style={[styles.vacio, { color: theme.textMuted }]}>{t(`${k}.noConjuntos`)}</Text>;
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable
              accessibilityLabel={t("common.back")}
              accessibilityRole="button"
              onPress={salir}
              style={styles.atras}
            >
              <ChevronLeft color={theme.text} size={22} />
            </Pressable>
          ),
        }}
      />
      <ScrollDeFormulario
        contentContainerStyle={styles.formulario}
        keyboardShouldPersistTaps="handled"
        style={styles.llenar}
      >
        <Tarjeta estilo={styles.tarjeta}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t(`${k}.secciones.destinatarios`)}
          </Text>
          {comunicado ? (
            <>
              <Dato nombre={t(`${k}.fields.conjunto`)} valor={comunicado.nombre_conjunto} />
              <Dato
                nombre={t(`${k}.fields.destinatarios`)}
                valor={t(`comunicados.destinatarios.${destinatarios}`)}
              />
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.noEditable`)}</Text>
            </>
          ) : (
            <>
              {conjuntos.length > 1 ? (
                <Lista
                  activo={idConjunto}
                  etiqueta={t(`${k}.fields.conjunto`)}
                  onCambiar={setIdConjunto}
                  opciones={conjuntos.map((c) => ({
                    id: c.id_conjunto_residencial,
                    nombre: c.nombre_conjunto,
                  }))}
                />
              ) : null}
              <Lista
                activo={destinatarios}
                elegir={t(`${k}.elegirPara`)}
                etiqueta={t(`${k}.fields.destinatarios`)}
                onCambiar={(id) => setDestinatarios(id as DestinatariosComunicado)}
                opciones={DESTINATARIOS.map((id) => ({
                  id,
                  nombre: t(`comunicados.destinatarios.${id}`),
                }))}
              />
            </>
          )}
        </Tarjeta>

        <Tarjeta estilo={styles.tarjeta}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t(`${k}.secciones.contenido`)}
          </Text>
          <Lista
            activo={tipo}
            elegir={t(`${k}.elegirTipo`)}
            etiqueta={t(`${k}.fields.tipo`)}
            onCambiar={(id) => setTipo(id as TipoComunicado)}
            opciones={TIPOS_FORMULARIO.map((id) => ({ id, nombre: t(`comunicados.tipos.${id}`) }))}
          />
          {esConvocatoria ? (
            <CampoDeFecha
              alCambiar={setFechaEvento}
              alCerrar={() => setTocados((p) => ({ ...p, evento: true }))}
              error={fechaEvento || tocados.evento ? errores.evento : undefined}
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
            error={tocados.texto ? errores.texto : undefined}
            etiqueta={t(`${k}.fields.texto`)}
            maxLength={COMUNICADO_TEXTO_MAX_LENGTH}
            multiline
            onBlur={() => setTocados((p) => ({ ...p, texto: true }))}
            valor={texto}
          />
        </Tarjeta>

        <Tarjeta estilo={styles.tarjeta}>
          <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
            {t(`${k}.secciones.adjuntos`)}
          </Text>
          <ImagenAdjunta
            actual={imagenActual}
            alQuitarActual={() => setImagenActual("")}
            etiqueta={t(`${k}.fields.urlAdjunto`)}
            etiquetaActual={t(`${k}.imagenActual`)}
            imagen={imagen}
          />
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
            error={errores.expiracion}
            etiqueta={t(`${k}.fields.fechaExpiracion`)}
            maximo={rango.max}
            minimo={rango.min}
            valor={fechaExpiracion}
          />
        </Tarjeta>

        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
      </ScrollDeFormulario>

      <View style={[styles.botones, { borderTopColor: theme.border }]}>
        <Boton
          alPresionar={salir}
          deshabilitado={enviando}
          estilo={styles.boton}
          etiqueta={t("common.cancel")}
          variante="secundario"
        />
        <Boton
          alPresionar={() => void guardar()}
          cargando={enviando}
          deshabilitado={incompleto || imagen.subiendo}
          estilo={styles.boton}
          etiqueta={t(`${k}.${editando ? "guardar" : "publicar"}`)}
        />
      </View>
      {ventana}
    </>
  );
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  const theme = useTheme();
  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{nombre}</Text>
      <Text style={{ color: theme.text }}>{valor}</Text>
    </View>
  );
}

// ¿Qué? Un campo que se elige de una lista: la etiqueta arriba y el selector común de la app, sin buscador para listas cortas.
function Lista({
  etiqueta,
  elegir,
  opciones,
  activo,
  onCambiar,
}: {
  etiqueta: string;
  // Título de la hoja; sin él se usan los textos de «conjunto», que traen buscador.
  elegir?: string;
  opciones: { id: string; nombre: string }[];
  activo: string;
  onCambiar: (id: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.grupo}>
      <Text style={[styles.etiqueta, { color: theme.text }]}>{etiqueta}</Text>
      <SelectorConjunto
        activo={activo}
        conjuntos={opciones}
        etiqueta={etiqueta}
        onCambiar={onCambiar}
        sinBuscador={!!elegir}
        textos={
          elegir
            ? {
                elegir,
                buscar: t("selectorConjunto.buscar"),
                sinResultados: t("selectorConjunto.sinResultados"),
              }
            : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  atras: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  formulario: { gap: Espacios.m, padding: Espacios.l },
  tarjeta: { gap: Espacios.m },
  titulo: { fontSize: 15, fontWeight: "700" },
  grupo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  vacio: { padding: Espacios.l },
  botones: { flexDirection: "row", gap: Espacios.m, padding: Espacios.l, borderTopWidth: 1 },
  boton: { flex: 1 },
});
