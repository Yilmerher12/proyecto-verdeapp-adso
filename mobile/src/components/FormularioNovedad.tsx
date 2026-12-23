import { useState } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { mensajeDeError } from "@/api/mensaje-de-error";
import { Boton } from "@/components/Boton";
import type { ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { CampoDeFecha } from "@/components/CampoDeFecha";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Dato, Lista } from "@/components/CamposDeFormulario";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { SelectorConjuntosPorLocalidad } from "@/components/SelectorConjuntosPorLocalidad";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import { expiracionComoInstante, motivoFecha, rangoFechas } from "@/comunicados/reglas";
import { formatearDiaMes } from "@/fechas/formato";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useSalirConCambios } from "@/hooks/use-salir-con-cambios";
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

// ¿Qué? El formulario de una novedad en tres tarjetas (issue #905): destinatarios (rol y conjuntos), contenido (mensaje), y adjuntos y
//       vencimiento (imagen, video de YouTube y fecha). Para publicar envía `POST /api/v1/novedades`; con `novedad` es el de EDITAR y
//       envía `PATCH /api/v1/novedades/{id}`.
// ¿Para qué? Es el formulario de `AdminNovedadesPage.tsx` de la web. Primero QUIÉN la recibe, luego QUÉ dice y al final CUÁNDO. No hay
//           título: ni la web ni el backend lo tienen, solo el mensaje.
// ¿Impacto? «Todos los conjuntos» manda la lista vacía y avisa que es un aviso masivo; «Elegir conjuntos» exige al menos uno. «Cancelar»
//           y «Publicar» quedan fijos abajo, y «Publicar» está apagado mientras falte un obligatorio o suba la foto. La expiración vacía la
//           calcula el backend (30 días). Si el envío falla no se pierde nada. Al editar, el rol y los conjuntos se ven como texto: el
//           backend solo deja cambiar el texto, el adjunto, el video y la fecha.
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
  const [destino, setDestino] = useState<Destino>("TODOS");
  const [elegidos, setElegidos] = useState<ConjuntoBuscado[]>([]);
  const [eligiendo, setEligiendo] = useState(false);
  const [texto, setTexto] = useState(novedad?.texto ?? "");
  const [video, setVideo] = useState(novedad?.url_video ?? "");
  const [imagenActual, setImagenActual] = useState(novedad?.url_adjunto ?? "");
  const [fechaExpiracion, setFechaExpiracion] = useState(
    novedad?.fecha_expiracion.slice(0, 10) ?? "",
  );
  const [tocados, setTocados] = useState({ texto: false, conjuntos: false, video: false });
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
  const incompleto = !!(errores.texto || errores.conjuntos || errores.video || errores.expiracion);

  const [inicial] = useState({ alcance, texto, video, imagenActual, fechaExpiracion });
  const cambiado =
    alcance !== inicial.alcance ||
    destino !== "TODOS" ||
    texto !== inicial.texto ||
    video !== inicial.video ||
    imagenActual !== inicial.imagenActual ||
    fechaExpiracion !== inicial.fechaExpiracion ||
    !!imagen.url ||
    imagen.subiendo;
  const { salir, elementos } = useSalirConCambios(cambiado, alCancelar);

  function cerrarSelector() {
    setEligiendo(false);
    setTocados((p) => ({ ...p, conjuntos: true }));
  }

  async function guardar() {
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

  // Lo que dice el campo «Conjuntos»: nunca queda vacío ni hace falta otro campo para saber qué se eligió.
  const deLocalidades = new Set(elegidos.map((c) => c.nombre_localidad));
  const cuantos =
    destino === "TODOS"
      ? t(`${k}.destinoTodos`)
      : elegidos.length === 0
        ? t(`${k}.elegirBoton`)
        : elegidos.length === 1
          ? elegidos[0].nombre_conjunto
          : deLocalidades.size === 1
            ? t(`${k}.deLocalidad`, {
                total: elegidos.length,
                localidad: elegidos[0].nombre_localidad,
              })
            : t(`${k}.deVarias`, { total: elegidos.length, localidades: deLocalidades.size });
  const sugerida = expiracionSugeridaNovedad();
  // En «Para», «Todos» a secas se confunde con «Todos los conjuntos»: aquí dice «Todos los roles».
  const nombreDeAlcance = (id: AlcanceNovedad) =>
    id === "TODOS" ? t(`${k}.paraTodos`) : t(`novedades.alcances.${id}`);
  const titulo = (seccion: string) => (
    <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
      {t(`${k}.secciones.${seccion}`)}
    </Text>
  );

  return (
    <>
      {elementos}
      <ScrollDeFormulario
        contentContainerStyle={styles.formulario}
        keyboardShouldPersistTaps="handled"
        style={styles.llenar}
      >
        <Tarjeta estilo={styles.tarjeta}>
          {titulo("destinatarios")}
          {novedad ? (
            <>
              <Dato nombre={t(`${k}.campos.alcance`)} valor={nombreDeAlcance(alcance)} />
              <Dato
                nombre={t(`${k}.campos.destino`)}
                valor={
                  novedad.conjuntos.length === 0
                    ? t(`${k}.destinoTodos`)
                    : novedad.conjuntos.map((c) => c.nombre_conjunto).join(" · ")
                }
              />
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                {t(`${k}.noEditableAlcance`)}
              </Text>
            </>
          ) : (
            <>
              <Lista
                activo={alcance}
                elegir={t(`${k}.elegirPara`)}
                etiqueta={t(`${k}.campos.alcance`)}
                onCambiar={(id) => setAlcance(id as AlcanceNovedad)}
                opciones={ALCANCES.map((id) => ({ id, nombre: nombreDeAlcance(id) }))}
              />
              <View style={styles.grupo}>
                <Text style={[styles.etiqueta, { color: theme.text }]}>
                  {t(`${k}.campos.destino`)}
                </Text>
                <Pressable
                  accessibilityLabel={`${t(`${k}.campos.destino`)}: ${cuantos}`}
                  accessibilityRole="button"
                  onPress={() => setEligiendo(true)}
                  style={[
                    styles.campo,
                    { backgroundColor: theme.field, borderColor: theme.borderControl },
                  ]}
                >
                  <Text style={[styles.valor, { color: theme.text }]}>{cuantos}</Text>
                  <Text accessible={false} style={{ color: theme.textMuted }}>
                    ▾
                  </Text>
                </Pressable>
                {destino === "TODOS" ? (
                  <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                    {t(`${k}.avisoMasivo`)}
                  </Text>
                ) : null}
                {tocados.conjuntos && errores.conjuntos ? (
                  <Text accessibilityRole="alert" style={{ color: theme.error, fontSize: 13 }}>
                    {errores.conjuntos}
                  </Text>
                ) : null}
              </View>
            </>
          )}
        </Tarjeta>

        <Tarjeta estilo={styles.tarjeta}>
          {titulo("contenido")}
          <CampoDeTexto
            alCambiar={(valor) => {
              setTexto(valor);
              setError(null);
            }}
            ayuda={`${texto.length}/${NOVEDAD_TEXTO_MAX_LENGTH}`}
            error={tocados.texto ? errores.texto : undefined}
            etiqueta={t(`${k}.campos.texto`)}
            maxLength={NOVEDAD_TEXTO_MAX_LENGTH}
            multiline
            onBlur={() => setTocados((p) => ({ ...p, texto: true }))}
            valor={texto}
          />
        </Tarjeta>

        <Tarjeta estilo={styles.tarjeta}>
          {titulo("adjuntos")}
          <ImagenAdjunta
            actual={imagenActual}
            alQuitarActual={() => setImagenActual("")}
            etiqueta={t(`${k}.campos.imagen`)}
            etiquetaActual={t(`${k}.imagenActual`)}
            imagen={imagen}
          />
          <CampoDeTexto
            alCambiar={(valor) => {
              setVideo(valor);
              setError(null);
            }}
            error={tocados.video ? errores.video : undefined}
            keyboardType="url"
            etiqueta={t(`${k}.campos.video`)}
            maxLength={ENLACE_MAX_LENGTH}
            onBlur={() => setTocados((p) => ({ ...p, video: true }))}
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
            error={errores.expiracion}
            etiqueta={t(`${k}.campos.expiracion`)}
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

      <SelectorConjuntosPorLocalidad
        alAceptar={(conjuntos) => {
          setDestino("ELEGIR");
          setElegidos(conjuntos);
          cerrarSelector();
        }}
        alCerrar={(entroAElegir) => {
          if (!entroAElegir) return setEligiendo(false);
          // Entró a elegir y no confirmó: no vuelve sola a «Todos», para no publicar a toda la ciudad sin querer.
          setDestino("ELEGIR");
          cerrarSelector();
        }}
        alElegirTodos={() => {
          setDestino("TODOS");
          setElegidos([]);
          setEligiendo(false);
        }}
        elegidos={elegidos}
        todos={destino === "TODOS"}
        visible={eligiendo}
      />
    </>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  formulario: { gap: Espacios.m, padding: Espacios.l },
  tarjeta: { gap: Espacios.m },
  titulo: { fontSize: 15, fontWeight: "700" },
  grupo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  campo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Espacios.m,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
  },
  valor: { flex: 1, fontSize: 16, fontWeight: "600" },
  botones: { flexDirection: "row", gap: Espacios.m, padding: Espacios.l, borderTopWidth: 1 },
  boton: { flex: 1 },
});
