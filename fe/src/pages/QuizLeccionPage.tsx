/**
 * Archivo: pages/QuizLeccionPage.tsx
 * ¿Qué? El quiz de una lección en su propia pantalla: una pregunta a la vez, sin video ni texto a la vista.
 * ¿Para qué? Issue #961: el Residente aprueba la lección con 4 de 4 (issue #960, el servidor califica).
 * ¿Impacto? El navegador nunca recibe cuál opción es la correcta; las respuestas enviadas no se cambian.
 */

import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";

import { motivoDelServidor } from "@/api/axios";
import { ResultadoQuiz, type Resultado } from "@/components/educativo/ResultadoQuiz";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { ANCHO_PAGINA } from "@/config/anchoPagina";
import {
  enviarQuiz,
  listarContenido,
  obtenerQuiz,
  type ContenidoEducativo,
  type PreguntaIntento,
} from "@/lib/contenidoEducativoApi";
import { modulosDe, rutaCategoria, rutaLeccion, vecinosDe } from "@/lib/progresoEducativo";

export function QuizLeccionPage() {
  const { id = "" } = useParams<{ id: string }>();
  // ¿Qué? "key": al pasar a otra lección se empieza de cero.
  return <Quiz key={id} id={id} />;
}

function Quiz({ id }: { id: string }) {
  const { t } = useTranslation();
  const p = "quiz";
  const navigate = useNavigate();
  const [contenido, setContenido] = useState<ContenidoEducativo[]>([]);
  const [preguntas, setPreguntas] = useState<PreguntaIntento[]>([]);
  const [respuestas, setRespuestas] = useState<number[]>([]);
  const [numero, setNumero] = useState(0);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pedir = useCallback(
    () =>
      obtenerQuiz(id)
        .then((quiz) => setPreguntas(quiz.preguntas))
        .catch((err) => setError(motivoDelServidor(err) ?? t(`${p}.loadError`)))
        .finally(() => setCargando(false)),
    [id, t],
  );

  useEffect(() => {
    void pedir();
    listarContenido()
      .then(setContenido)
      .catch(() => setContenido([]));
  }, [pedir]);

  const reiniciar = () => {
    setPreguntas([]);
    setRespuestas([]);
    setNumero(0);
    setResultado(null);
    setError(null);
    setCargando(true);
    void pedir();
  };

  const leccion = contenido.find((c) => c.id_contenido === id);
  const siguiente = leccion
    ? vecinosDe(modulosDe(contenido, leccion.modulo_categoria), id).siguiente
    : undefined;
  const pregunta = preguntas[numero];
  const elegida = respuestas[numero];
  const ultima = numero === preguntas.length - 1;

  const avanzar = async () => {
    if (!ultima) {
      setNumero(numero + 1);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      setResultado(
        await enviarQuiz(
          id,
          preguntas.map((q, i) => ({ pregunta: q.indice, opcion: respuestas[i] })),
        ),
      );
    } catch (err) {
      setError(motivoDelServidor(err) ?? t(`${p}.sendError`));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className={`${ANCHO_PAGINA.formulario} space-y-6 pt-6 pb-12`}>
      <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card">
        {!resultado && (
          <Link
            to={rutaLeccion(id)}
            className="link-text focus-ring touch-target-h flex w-fit items-center gap-1.5 rounded-lg text-sm font-semibold"
          >
            <ChevronLeft className="icon-sm" aria-hidden="true" />
            {t(`${p}.exit`)}
          </Link>
        )}
        {leccion && (
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {leccion.titulo_tema}
          </h1>
        )}

        {error && (
          <>
            <Alert type="error" message={error} />
            <Button variant="secondary" fullWidth type="button" onClick={reiniciar}>
              {t(`${p}.restart`)}
            </Button>
          </>
        )}

        {cargando ? (
          <Esqueleto mensaje={t("common.loading")} variante="filas" />
        ) : resultado ? (
          <ResultadoQuiz
            resultado={resultado}
            onRepasar={(tema) =>
              navigate(`${rutaLeccion(id)}${tema ? `?tema=${encodeURIComponent(tema)}` : ""}`)
            }
            onReintentar={reiniciar}
            onSeguir={() =>
              navigate(
                siguiente
                  ? rutaLeccion(siguiente.id_contenido)
                  : rutaCategoria(leccion?.modulo_categoria ?? ""),
              )
            }
            textoSeguir={t(siguiente ? `${p}.nextLesson` : `${p}.backToCategory`)}
          />
        ) : (
          pregunta && (
            <div key={numero} className="animate-fade-in space-y-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {t(`${p}.position`, { n: numero + 1, total: preguntas.length })}
              </p>
              <fieldset className="space-y-3">
                <legend className="mb-3 text-base font-bold text-gray-900 dark:text-white">
                  {pregunta.texto}
                </legend>
                {pregunta.opciones.map((opcion) => (
                  <label
                    key={opcion.indice}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-4 text-sm text-gray-900 has-checked:border-accent-600 has-checked:bg-accent-50 dark:border-night-line dark:text-white dark:has-checked:border-accent-300 dark:has-checked:bg-accent-300/10"
                  >
                    <input
                      type="radio"
                      name="opcion"
                      checked={elegida === opcion.indice}
                      onChange={() => {
                        const copia = [...respuestas];
                        copia[numero] = opcion.indice;
                        setRespuestas(copia);
                      }}
                      className="focus-ring size-4 shrink-0 accent-accent-700"
                    />
                    {opcion.texto}
                  </label>
                ))}
              </fieldset>
              <Button
                variant="primary"
                fullWidth
                type="button"
                onClick={avanzar}
                disabled={elegida === undefined || enviando}
              >
                {t(enviando ? "common.saving" : ultima ? `${p}.send` : `${p}.next`)}
              </Button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
