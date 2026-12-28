/**
 * Archivo: components/educativo/VistaPreviaLeccion.tsx
 * ¿Qué? Lo que verá el Residente, mientras el Administrador escribe: la lección y el quiz.
 * ¿Para qué? Revisar sin guardar. La lección usa el mismo componente que la pantalla del Residente.
 * ¿Impacto? El quiz es de muestra: no califica ni guarda nada.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { MuroLeccion, type DatosLeccion } from "@/components/educativo/MuroLeccion";
import { Button } from "@/components/ui/Button";
import { PanelPestana } from "@/components/ui/PanelPestana";
import { Pestanas } from "@/components/ui/Pestanas";
import { MIN_PREGUNTAS } from "@/lib/leccionFormulario";
import { preguntaCompleta, type Pregunta } from "@/lib/preguntasQuiz";

export function VistaPreviaLeccion({
  modulo,
  preguntas,
}: {
  modulo: DatosLeccion;
  preguntas: Pregunta[];
}) {
  const { t } = useTranslation();
  const p = "adminModulo.preview";
  const [pestana, setPestana] = useState<"leccion" | "quiz">("leccion");
  const [numero, setNumero] = useState(0);
  const completas = preguntas.filter(preguntaCompleta);
  const actual = Math.min(numero, Math.max(completas.length - 1, 0));
  const pregunta = completas[actual];

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
        {t(`${p}.label`)}
      </p>
      <Pestanas
        ariaLabel={t(`${p}.tabs`)}
        idBase="vista-previa-tab"
        idPanel="vista-previa-panel"
        activa={pestana}
        onCambiar={setPestana}
        compacta
        pestanas={[
          { id: "leccion", etiqueta: t(`${p}.lesson`) },
          { id: "quiz", etiqueta: t(`${p}.quiz`) },
        ]}
      />
      <PanelPestana
        id="vista-previa-panel"
        labelledBy={`vista-previa-tab-${pestana}`}
        claveActiva={pestana}
      >
        {pestana === "leccion" ? (
          <div className="space-y-3">
            <MuroLeccion modulo={modulo} plegable />
            {completas.length >= MIN_PREGUNTAS && (
              <Button variant="primary" fullWidth type="button" onClick={() => setPestana("quiz")}>
                {t(`${p}.takeQuiz`)}
              </Button>
            )}
          </div>
        ) : !pregunta ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">{t(`${p}.noQuestions`)}</p>
        ) : (
          <div key={actual} className="space-y-3">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t(`${p}.position`, { n: actual + 1, total: completas.length })}
            </p>
            <p className="text-base font-bold text-gray-900 dark:text-white">{pregunta.texto}</p>
            {pregunta.opciones.map((opcion) => (
              <label
                key={opcion}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-3 text-sm text-gray-900 dark:border-night-line dark:text-white"
              >
                <input type="radio" name="vista-previa-opcion" className="accent-accent-700" />
                {opcion}
              </label>
            ))}
            <div className="flex justify-between">
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={actual === 0}
                onClick={() => setNumero(actual - 1)}
              >
                <ChevronLeft className="icon-sm" aria-hidden="true" />
                {t(`${p}.previous`)}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={actual >= completas.length - 1}
                onClick={() => setNumero(actual + 1)}
              >
                {t(`${p}.next`)}
                <ChevronRight className="icon-sm" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </PanelPestana>
    </div>
  );
}
