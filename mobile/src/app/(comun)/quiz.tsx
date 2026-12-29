// ¿Qué? El quiz a pantalla completa: una pregunta a la vez, con «Anterior», y el resultado.
// ¿Para qué? Responder sin el texto ni el video a la vista.
// ¿Impacto? Salir a medias pide confirmación (también con «atrás» del teléfono). El servidor califica.
import { useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from "expo-router";
import { Check, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

import {
  enviarQuiz,
  listarContenido,
  obtenerQuiz,
  type ContenidoEducativo,
  type Quiz,
  type Resultado,
} from "@/aprender/api";
import { modulosDe } from "@/aprender/progreso";
import { ResultadoDelQuiz } from "@/components/aprender/ResultadoDelQuiz";
import { Boton } from "@/components/Boton";
import { EsqueletoLista, EstadoDeError } from "@/components/EstadosComunes";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

const LETRAS = "ABC";

export default function PantallaQuiz() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const margenes = useSafeAreaInsets();
  const { pedirConfirmacion, ventana } = useConfirmar();

  const [preguntas, setPreguntas] = useState<Quiz["preguntas"]>([]);
  const [respuestas, setRespuestas] = useState<number[]>([]);
  const [numero, setNumero] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [errorDeCarga, setErrorDeCarga] = useState<unknown>(null);
  const [falloAlEnviar, setFalloAlEnviar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [contenido, setContenido] = useState<ContenidoEducativo[]>([]);

  const pedir = useCallback(
    () =>
      obtenerQuiz(id)
        .then((quiz) => {
          setPreguntas(quiz.preguntas);
          setErrorDeCarga(null);
        })
        .catch(setErrorDeCarga),
    [id],
  );

  useEffect(() => {
    void pedir();
    listarContenido()
      .then(setContenido)
      .catch(() => undefined);
  }, [pedir]);

  usePreventRemove(!resultado && respuestas.length > 0, ({ data }) =>
    pedirConfirmacion({
      titulo: t("quiz.exitTitle"),
      mensaje: t("quiz.exitMessage"),
      confirmar: t("quiz.exitConfirm"),
      cancelar: t("quiz.stay"),
      color: "rojo",
      alConfirmar: () => navigation.dispatch(data.action),
    }),
  );

  const leccion = contenido.find((c) => c.id_contenido === id);
  const vecinas = leccion ? modulosDe(contenido, leccion.modulo_categoria) : [];
  const siguiente = leccion
    ? vecinas[vecinas.findIndex((m) => m.id_contenido === id) + 1]
    : undefined;
  const pregunta = preguntas[numero];
  const elegida = respuestas[numero];
  const ultima = numero === preguntas.length - 1;

  function reiniciar() {
    setPreguntas([]);
    setRespuestas([]);
    setNumero(0);
    setResultado(null);
    setFalloAlEnviar(false);
    void pedir();
  }

  async function avanzar() {
    if (!ultima) return setNumero(numero + 1);
    setEnviando(true);
    setFalloAlEnviar(false);
    try {
      setResultado(
        await enviarQuiz(
          id,
          preguntas.map((q, i) => ({ pregunta: q.indice, opcion: respuestas[i] })),
        ),
      );
    } catch {
      setFalloAlEnviar(true);
    } finally {
      setEnviando(false);
    }
  }

  const volverALaLeccion = (params: { id: string; tema: string }) =>
    router.dismissTo({ pathname: "/residente/leccion", params });

  return (
    <View style={[styles.todo, { backgroundColor: theme.inset, paddingTop: margenes.top }]}>
      <View style={styles.cabecera}>
        <Pressable
          accessibilityLabel={t("quiz.exit")}
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.cerrar}
        >
          <X color={theme.text} size={24} />
        </Pressable>
      </View>
      {/* En su propia fila, para que las barras queden alineadas con las tarjetas. */}
      {!resultado && pregunta && (
        <View style={styles.rayas}>
          {preguntas.map((q, i) => (
            <View
              key={q.indice}
              style={[styles.raya, { backgroundColor: i <= numero ? theme.accent : theme.border }]}
            />
          ))}
        </View>
      )}

      {errorDeCarga ? (
        <EstadoDeError alReintentar={() => void pedir()} error={errorDeCarga} />
      ) : resultado ? (
        <>
          <ScrollView contentContainerStyle={[styles.contenido, styles.alCentro]}>
            <ResultadoDelQuiz resultado={resultado} />
          </ScrollView>
          <View style={[styles.botones, { paddingBottom: margenes.bottom + Espacios.m }]}>
            {resultado.aprobado ? (
              <>
                <Boton
                  alPresionar={() =>
                    siguiente
                      ? volverALaLeccion({ id: siguiente.id_contenido, tema: "" })
                      : router.back()
                  }
                  etiqueta={t(siguiente ? "quiz.nextLesson" : "quiz.backToCategory")}
                />
                <Boton
                  alPresionar={reiniciar}
                  etiqueta={t("quiz.practice")}
                  variante="secundario"
                />
              </>
            ) : (
              <>
                <Boton alPresionar={reiniciar} etiqueta={t("quiz.retry")} />
                <Boton
                  alPresionar={() =>
                    volverALaLeccion({ id, tema: resultado.temas_fallados[0] ?? "" })
                  }
                  etiqueta={t("quiz.reviewLesson")}
                  variante="secundario"
                />
              </>
            )}
          </View>
        </>
      ) : !pregunta ? (
        <EsqueletoLista />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.contenido}>
            <View style={[styles.pregunta, { backgroundColor: theme.card }]}>
              <Text style={[styles.numero, { color: theme.accent }]}>
                {t("quiz.position", { n: numero + 1, total: preguntas.length })}
              </Text>
              <Text accessibilityRole="header" style={[styles.enunciado, { color: theme.text }]}>
                {pregunta.texto}
              </Text>
            </View>
            {pregunta.opciones.map((opcion, i) => {
              const marcada = elegida === opcion.indice;
              return (
                <Pressable
                  accessibilityLabel={opcion.texto}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: marcada }}
                  key={opcion.indice}
                  onPress={() => {
                    const copia = [...respuestas];
                    copia[numero] = opcion.indice;
                    setRespuestas(copia);
                  }}
                  style={[
                    styles.opcion,
                    {
                      backgroundColor: theme.card,
                      borderColor: marcada ? theme.accent : theme.card,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.letra,
                      { backgroundColor: marcada ? theme.accent : theme.inset },
                    ]}
                  >
                    {marcada ? (
                      <Check color={theme.onAccent} size={18} />
                    ) : (
                      <Text style={[styles.textoLetra, { color: theme.text }]}>{LETRAS[i]}</Text>
                    )}
                  </View>
                  <Text style={[styles.textoOpcion, { color: theme.text }]}>{opcion.texto}</Text>
                </Pressable>
              );
            })}
            {falloAlEnviar && (
              <Text accessibilityRole="alert" style={{ color: theme.error }}>
                {t("quiz.sendError")}
              </Text>
            )}
          </ScrollView>
          <View
            style={[styles.botones, styles.enFila, { paddingBottom: margenes.bottom + Espacios.m }]}
          >
            {numero > 0 && (
              <Boton
                alPresionar={() => setNumero(numero - 1)}
                estilo={styles.mitad}
                etiqueta={t("quiz.previous")}
                variante="secundario"
              />
            )}
            <Boton
              alPresionar={() => void avanzar()}
              cargando={enviando}
              deshabilitado={elegida === undefined}
              estilo={styles.mitad}
              etiqueta={t(ultima ? "quiz.send" : "quiz.next")}
            />
          </View>
        </>
      )}
      {ventana}
    </View>
  );
}

const styles = StyleSheet.create({
  todo: { flex: 1 },
  cabecera: { paddingHorizontal: Espacios.l },
  cerrar: {
    width: Medidas.alturaTactil,
    height: Medidas.alturaTactil,
    justifyContent: "center",
  },
  rayas: { flexDirection: "row", gap: Espacios.xs, paddingHorizontal: Espacios.l },
  raya: { flex: 1, height: 8, borderRadius: Radios.pildora },
  contenido: { padding: Espacios.l, gap: Espacios.m },
  alCentro: { flexGrow: 1, justifyContent: "center" },
  pregunta: { borderRadius: Radios.tarjeta, padding: Espacios.l, gap: Espacios.s },
  numero: { fontSize: 13, fontWeight: "700" },
  enunciado: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    borderRadius: Radios.tarjeta,
    borderWidth: 2,
    padding: Espacios.l,
  },
  letra: {
    width: 34,
    height: 34,
    borderRadius: Radios.pildora,
    alignItems: "center",
    justifyContent: "center",
  },
  textoLetra: { fontWeight: "800" },
  textoOpcion: { flex: 1, fontSize: 15 },
  botones: { paddingHorizontal: Espacios.l, paddingTop: Espacios.s, gap: Espacios.s },
  enFila: { flexDirection: "row" },
  mitad: { flex: 1 },
});
