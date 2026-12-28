/**
 * Archivo: components/educativo/EditorPreguntas.tsx
 * ¿Qué? Las preguntas del quiz de un módulo: texto, 3 opciones, cuál es la correcta y la tarjeta que la explica.
 * ¿Para qué? Issue #960: con al menos 6 preguntas el Residente puede aprobar la lección.
 * ¿Impacto? Se puede guardar con menos; ese módulo queda «Sin quiz». Una pregunta a medias sí se señala.
 */

import { useTranslation } from "react-i18next";

import { InputField } from "@/components/ui/InputField";
import { MAX_PREGUNTAS, MIN_PREGUNTAS } from "@/lib/leccionFormulario";
import { preguntaCompleta, preguntaEmpezada, type Pregunta } from "@/lib/preguntasQuiz";

export function EditorPreguntas({
  preguntas,
  temas,
  revisar,
  onChange,
}: {
  preguntas: Pregunta[];
  temas: string[];
  revisar: boolean;
  onChange: (preguntas: Pregunta[]) => void;
}) {
  const { t } = useTranslation();
  const p = "adminModulo.quiz";
  const completas = preguntas.filter(preguntaCompleta).length;
  const cambiar = (i: number, cambios: Partial<Pregunta>) =>
    onChange(preguntas.map((x, j) => (j === i ? { ...x, ...cambios } : x)));

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {t(`${p}.counter`, { count: completas, min: MIN_PREGUNTAS })}
        {completas < MIN_PREGUNTAS && ` ${t(`${p}.noQuiz`)}`}
      </p>
      {Array.from({ length: MAX_PREGUNTAS }, (_, i) => {
        const pregunta = preguntas[i];
        const aMedias = preguntaEmpezada(pregunta) && !preguntaCompleta(pregunta);
        return (
          <details
            key={i}
            className="rounded-xl border border-gray-200 px-3 dark:border-night-line"
          >
            <summary className="focus-ring touch-target-h cursor-pointer rounded-lg py-3 text-sm font-bold text-gray-900 dark:text-white">
              {t(`${p}.number`, { n: i + 1 })}
              {preguntaCompleta(pregunta) && " ✓"}
              {revisar && aMedias && (
                <span className="ml-2 font-normal text-red-600 dark:text-red-300" role="alert">
                  {t(`${p}.incomplete`)}
                </span>
              )}
            </summary>
            <div className="space-y-3 pb-4">
              <InputField
                label={t(`${p}.question`)}
                name={`pregunta-${i}`}
                value={pregunta.texto}
                maxLength={200}
                onChange={(e) => cambiar(i, { texto: e.target.value })}
              />
              <fieldset className="space-y-2">
                <legend className="text-xs text-gray-500 dark:text-gray-400">
                  {t(`${p}.markCorrect`)}
                </legend>
                {pregunta.opciones.map((opcion, j) => (
                  <div key={j} className="flex items-end gap-2">
                    <input
                      type="radio"
                      name={`correcta-${i}`}
                      checked={pregunta.correcta === j}
                      onChange={() => cambiar(i, { correcta: j })}
                      aria-label={t(`${p}.isCorrect`, { n: j + 1 })}
                      className="focus-ring mb-3 size-4 shrink-0 cursor-pointer accent-accent-700"
                    />
                    <div className="min-w-0 flex-1">
                      <InputField
                        label={t(`${p}.option`, { n: j + 1 })}
                        name={`opcion-${i}-${j}`}
                        value={opcion}
                        maxLength={200}
                        onChange={(e) =>
                          cambiar(i, {
                            opciones: pregunta.opciones.map((o, k) =>
                              k === j ? e.target.value : o,
                            ),
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </fieldset>
              <label className="block text-xs text-gray-500 dark:text-gray-400">
                {t(`${p}.topic`)}
                <select
                  value={pregunta.tema ?? ""}
                  onChange={(e) => cambiar(i, { tema: e.target.value || null })}
                  className="focus-ring mt-1 w-full cursor-pointer rounded-lg border border-edge bg-gray-50 px-4 py-2.5 text-sm text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-white"
                >
                  <option value="">{t(`${p}.noTopic`)}</option>
                  {temas.map((tema) => (
                    <option key={tema} value={tema}>
                      {tema}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </details>
        );
      })}
    </div>
  );
}
