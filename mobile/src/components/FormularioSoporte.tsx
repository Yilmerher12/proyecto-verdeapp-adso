import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { Stack, usePreventRemove } from "expo-router";
import { ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react-native";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { useSesion } from "@/auth/SesionProvider";
import { AyudaMotivo } from "@/components/AyudaMotivo";
import { Boton } from "@/components/Boton";
import { BotonesFijos } from "@/components/BotonesFijos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { Lista } from "@/components/CamposDeFormulario";
import { Fila } from "@/components/Fila";
import { ImagenAdjunta } from "@/components/ImagenAdjunta";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Espacios, Medidas } from "@/constants/theme";
import { useImagenAdjunta } from "@/hooks/use-imagen-adjunta";
import { useTheme } from "@/hooks/use-theme";
import { MOTIVO_OTROS, TEXTO_SOPORTE_MAX, motivosDelRol } from "@/soporte/motivos";

// ¿Qué? Convierte el error de enviar en el texto que ve la persona.
function mensajeDeEnvio(error: unknown, t: ReturnType<typeof useTranslation>["t"]): string {
  if (!isAxiosError(error)) return t("soporte.errorAlEnviar");
  if (!error.response) return t("serverError.message");
  if (error.response.status === 429) return t("common.tooManyRequests");
  const detalle = error.response.data?.detail;
  return typeof detalle === "string" ? detalle : t("soporte.errorAlEnviar");
}

type Conjunto = components["schemas"]["ConjuntoAdministradoResponse"];

export type PasoSoporte = "problema" | "solucion" | "consulta" | "resuelta";

// ¿Qué? «Escribir» de Soporte técnico en tres pasos: elegir el problema, ver la solución y, solo si no sirvió, el
//       formulario «Tu consulta».
// ¿Para qué? Es `NovedadEnviadaForm` de la web, un paso por pantalla (issue #923). El nombre, el conjunto y la unidad
//           salen de la cuenta: nadie los escribe.
// ¿Impacto? El comentario es opcional, salvo con «Otros», y viaja dentro de `texto` («<motivo>: <comentario>»): el
//           backend no cambia. La flecha y el botón atrás vuelven un paso. «Cancelar» y atrás preguntan antes de borrar
//           lo escrito. Si el envío falla se conserva todo.
export function FormularioSoporte({
  paso,
  alCambiarPaso,
  alEnviar,
}: {
  paso: PasoSoporte;
  alCambiarPaso: (paso: PasoSoporte) => void;
  alEnviar: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const margenes = useSafeAreaInsets();
  const { perfil } = useSesion();
  const rolId = perfil?.role_id ?? 0;
  const [motivo, setMotivo] = useState("");
  const [comentario, setComentario] = useState("");
  const [conjuntos, setConjuntos] = useState<Conjunto[]>([]);
  const [idConjunto, setIdConjunto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const imagen = useImagenAdjunta();
  const { pedirConfirmacion, ventana } = useConfirmar();

  const esOtros = motivo === MOTIVO_OTROS;
  const nombreMotivo = motivo ? t(`soporte.motivos.${motivo}`) : "";
  const maxComentario = TEXTO_SOPORTE_MAX - `${nombreMotivo}: `.length;
  const faltaComentario = esOtros && !comentario.trim();

  // ¿Qué? El Administrador de Conjunto pide sus conjuntos para poder decir de cuál habla.
  // ¿Impacto? Si falla, la lista queda vacía y el campo no aparece: la consulta se puede enviar igual.
  useEffect(() => {
    if (rolId !== 4) return;
    void api
      .get<Conjunto[]>("/api/v1/conjunto-panel/mis-conjuntos")
      .then(({ data }) => setConjuntos(data))
      .catch(() => setConjuntos([]));
  }, [rolId]);

  // ¿Qué? Sale del formulario hacia un paso anterior. Con algo escrito o una foto, pregunta y lo borra.
  function salirDeLaConsulta(destino: PasoSoporte) {
    function salir() {
      setComentario("");
      setIdConjunto("");
      setError(null);
      imagen.limpiar();
      alCambiarPaso(destino);
    }
    if (!comentario.trim() && !imagen.url && !imagen.subiendo) return salir();
    pedirConfirmacion({
      titulo: t("common.descartar.titulo"),
      mensaje: t("common.descartar.mensaje"),
      confirmar: t("common.descartar.si"),
      cancelar: t("common.descartar.no"),
      color: "rojo",
      alConfirmar: salir,
    });
  }

  usePreventRemove(paso !== "problema", () => {
    if (paso === "consulta") salirDeLaConsulta("solucion");
    else alCambiarPaso("problema");
  });

  async function enviar() {
    setEnviando(true);
    setError(null);
    const escrito = comentario.trim();
    try {
      await api.post("/api/v1/novedades-enviadas", {
        texto: escrito ? `${nombreMotivo}: ${escrito}` : nombreMotivo,
        motivo,
        url_imagen: imagen.url || null,
        id_conjunto_residencial: idConjunto || null,
      });
      alEnviar();
    } catch (e) {
      setError(mensajeDeEnvio(e, t));
      setEnviando(false);
    }
  }

  const conPestanas = paso === "problema" || paso === "resuelta";
  const titulo = (
    <Stack.Screen
      options={{ title: t(conPestanas ? "navegacion.soporte" : "soporte.tuConsulta") }}
    />
  );
  const motivoElegido = (
    <Tarjeta>
      <Text style={{ color: theme.text, fontSize: 15 }}>{nombreMotivo}</Text>
    </Tarjeta>
  );

  if (paso === "problema") {
    return (
      <ScrollView contentContainerStyle={styles.contenido}>
        {titulo}
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("soporte.motivoTitulo")}
        </Text>
        <Tarjeta estilo={styles.lista}>
          {motivosDelRol(rolId).map((clave, i) => (
            <Fila key={clave} primera={i === 0}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setMotivo(clave);
                  alCambiarPaso("solucion");
                }}
                style={styles.opcion}
              >
                <Text style={[styles.textoOpcion, { color: theme.text }]}>
                  {t(`soporte.motivos.${clave}`)}
                </Text>
                <ChevronRight color={theme.textMuted} size={20} />
              </Pressable>
            </Fila>
          ))}
        </Tarjeta>
      </ScrollView>
    );
  }

  if (paso === "solucion") {
    return (
      <ScrollView contentContainerStyle={styles.contenido}>
        {titulo}
        {motivoElegido}
        <AyudaMotivo
          alContactar={() => alCambiarPaso("consulta")}
          alResolver={() => alCambiarPaso("resuelta")}
          motivo={motivo}
        />
      </ScrollView>
    );
  }

  if (paso === "resuelta") {
    return (
      <ScrollView contentContainerStyle={styles.contenido}>
        {titulo}
        <Tarjeta>
          <Text accessibilityRole="alert" style={[styles.gracias, { color: theme.text }]}>
            {t("soporte.ayuda.gracias")}
          </Text>
        </Tarjeta>
        <Boton
          alPresionar={() => alCambiarPaso("problema")}
          etiqueta={t("soporte.volver")}
          variante="secundario"
        />
      </ScrollView>
    );
  }

  return (
    <View style={[styles.llenar, { paddingBottom: margenes.bottom }]}>
      {titulo}
      {ventana}
      <ScrollDeFormulario
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        style={styles.llenar}
      >
        {motivoElegido}
        <Tarjeta estilo={styles.tarjeta}>
          <CampoDeTexto
            alCambiar={setComentario}
            ayuda={t("common.charCount", { actual: comentario.length, max: maxComentario })}
            error={faltaComentario ? t("soporte.faltaComentario") : undefined}
            etiqueta={t(esOtros ? "soporte.comentarioObligatorio" : "soporte.comentarioOpcional")}
            maxLength={maxComentario}
            multiline
            numberOfLines={4}
            placeholder={t("soporte.comentarioPlaceholder")}
            valor={comentario}
          />
          {conjuntos.length > 1 ? (
            <>
              <Lista
                activo={idConjunto}
                etiqueta={t("soporte.conjuntoEtiqueta")}
                onCambiar={setIdConjunto}
                opciones={[
                  { id: "", nombre: t("soporte.sinConjunto") },
                  ...conjuntos.map((c) => ({
                    id: c.id_conjunto_residencial,
                    nombre: c.nombre_conjunto,
                  })),
                ]}
              />
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                {t("soporte.conjuntoAyuda")}
              </Text>
            </>
          ) : null}
        </Tarjeta>

        <ImagenAdjunta etiqueta={t("soporte.imagen.etiqueta")} imagen={imagen} />

        {imagen.subiendo ? (
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>
            {t("soporte.imagen.esperar")}
          </Text>
        ) : null}
        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
      </ScrollDeFormulario>

      <BotonesFijos>
        <Boton
          alPresionar={() => salirDeLaConsulta("problema")}
          deshabilitado={enviando}
          estilo={styles.llenar}
          etiqueta={t("common.cancel")}
          variante="secundario"
        />
        <Boton
          alPresionar={() => void enviar()}
          cargando={enviando}
          deshabilitado={faltaComentario || imagen.subiendo}
          estilo={styles.llenar}
          etiqueta={t("soporte.enviar")}
        />
      </BotonesFijos>
    </View>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  contenido: { padding: Espacios.l, gap: Espacios.m },
  titulo: { fontSize: 16, fontWeight: "700" },
  lista: { paddingVertical: 0, gap: 0 },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    minHeight: Medidas.alturaTactil,
  },
  textoOpcion: { flex: 1, fontSize: 15 },
  tarjeta: { gap: Espacios.m },
  gracias: { fontSize: 16, textAlign: "center" },
});
