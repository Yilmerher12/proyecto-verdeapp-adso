/**
 * Archivo: components/educativo/ResultadoQuiz.tsx
 * ¿Qué? El resultado de un intento: anillo con la nota, confeti al aprobar y, si falló, qué repasar. El color dice qué tan cerca quedó.
 * ¿Para qué? Issue #961: decir la nota y el tema sin revelar la respuesta correcta.
 * ¿Impacto? Las animaciones se apagan con «Reducir movimiento» (index.css).
 */

import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";
import type { components } from "@/types/esquemaApi";

export type Resultado = components["schemas"]["ResultadoQuizResponse"];

const RADIO = 52;
const VUELTA = 2 * Math.PI * RADIO;
const CONFETI = ["bg-accent-600", "bg-amber-400", "bg-teal-400", "bg-purple-400"];

// ¿Qué? Un color por nivel: rojo (0 y 1), naranja (la mitad), verde claro (faltó 1) y verde (aprobado).
// ¿Impacto? El color nunca va solo: el título dice lo mismo con palabras.
const NIVELES = {
  inicio: { trazo: "stroke-red-600 dark:stroke-red-400", texto: "text-red-700 dark:text-red-300" },
  mitad: {
    trazo: "stroke-amber-500 dark:stroke-amber-300",
    texto: "text-amber-700 dark:text-amber-300",
  },
  casi: {
    trazo: "stroke-accent-400 dark:stroke-accent-500",
    texto: "text-accent-700 dark:text-accent-400",
  },
  aprobado: {
    trazo: "stroke-accent-700 dark:stroke-accent-300",
    texto: "text-accent-700 dark:text-accent-300",
  },
};

export function ResultadoQuiz({
  resultado,
  onRepasar,
  onReintentar,
  onSeguir,
  textoSeguir,
}: {
  resultado: Resultado;
  /** Abre la lección en la parte que falló. */
  onRepasar: (tema?: string) => void;
  onReintentar: () => void;
  onSeguir: () => void;
  textoSeguir: string;
}) {
  const { t } = useTranslation();
  const p = "quiz";
  const { aciertos, total, aprobado, temas_fallados } = resultado;
  const faltaron = total - aciertos;
  const nivel = aprobado
    ? "aprobado"
    : faltaron === 1
      ? "casi"
      : aciertos >= total / 2
        ? "mitad"
        : "inicio";

  return (
    <div className="relative space-y-4 overflow-hidden text-center">
      {aprobado && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 motion-reduce:hidden"
        >
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              className={`animate-confeti absolute top-0 h-2.5 w-1.5 rounded-sm ${CONFETI[i % CONFETI.length]}`}
              style={{ left: `${(i * 41) % 100}%`, animationDelay: `${(i % 6) * 90}ms` }}
            />
          ))}
        </div>
      )}

      <div className="relative mx-auto size-32">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={RADIO}
            fill="none"
            strokeWidth="10"
            className="stroke-gray-200 dark:stroke-night-line"
          />
          <circle
            cx="60"
            cy="60"
            r={RADIO}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={VUELTA}
            strokeDashoffset={VUELTA * (1 - aciertos / total)}
            style={{ "--vuelta": VUELTA } as React.CSSProperties}
            className={`animate-anillo ${NIVELES[nivel].trazo}`}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-gray-900 dark:text-white">
          {aciertos}/{total}
        </span>
      </div>

      <h2 className={`text-lg font-bold ${NIVELES[nivel].texto}`}>{t(`${p}.title.${nivel}`)}</h2>
      <p className="text-sm text-gray-600 dark:text-gray-300">
        {aprobado
          ? t(`${p}.passedHint`)
          : aciertos === 0
            ? t(`${p}.zeroHint`)
            : t(`${p}.missedHint`, { count: faltaron })}
      </p>

      <div className="relative space-y-2">
        <Button
          variant="primary"
          fullWidth
          type="button"
          onClick={aprobado ? onSeguir : onReintentar}
        >
          {aprobado ? textoSeguir : t(`${p}.retry`)}
        </Button>
        <Button
          variant="secondary"
          fullWidth
          type="button"
          onClick={aprobado ? onReintentar : () => onRepasar(temas_fallados[0])}
        >
          {t(aprobado ? `${p}.practice` : `${p}.reviewLesson`)}
        </Button>
      </div>

      {temas_fallados.length > 0 && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t(`${p}.failedParts`, { partes: temas_fallados.join(" · ") })}
        </p>
      )}
    </div>
  );
}
