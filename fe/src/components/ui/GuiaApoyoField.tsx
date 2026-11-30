/**
 * Archivo: components/ui/GuiaApoyoField.tsx
 * ¿Qué? Campo para la guía de apoyo del contenido educativo — a diferencia
 *       de ImagenAdjuntaField (solo imagen, un único modo), este deja
 *       elegir entre subir un archivo real (imagen o PDF) o pegar un link
 *       externo, porque la guía de apoyo legítimamente puede ser
 *       cualquiera de las dos cosas.
 * ¿Para qué? Antes este campo solo aceptaba un link escrito a mano.
 */
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Upload, X } from "lucide-react";
import { Spinner } from "./Spinner";
import { ProgressBar } from "./ProgressBar";
import { motivoDelServidor } from "@/api/axios";
import { subirAdjunto } from "@/lib/uploadsApi";
import { ENLACE_MAX_LENGTH } from "@/lib/validacion";

interface GuiaApoyoFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  /** ¿Qué? Issue #314: error del link pegado a mano (no https://), lo decide la página. */
  errorEnlace?: string;
  onBlurEnlace?: () => void;
}

const TIPOS_PERMITIDOS = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const TAMANO_MAXIMO_BYTES = 5 * 1024 * 1024;

export function GuiaApoyoField({
  label,
  value,
  onChange,
  errorEnlace,
  onBlurEnlace,
}: GuiaApoyoFieldProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [progreso, setProgreso] = useState<number | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  // ¿Qué? Si ya hay un valor guardado, se infiere el modo desde su forma
  //       (un archivo subido por VerdeApp siempre empieza con /uploads/).
  const [modo, setModo] = useState<"archivo" | "link">(
    value && !value.startsWith("/uploads/") ? "link" : "archivo",
  );
  // ¿Qué? Lo último que tuvo cada modo (el archivo subido y el link escrito), por separado.
  // ¿Para qué? Issue #616: antes, cambiar de modo borraba el valor, y también pulsar el modo que ya
  //           estaba activo; escribir un link, mirar "Subir archivo" y volver lo perdía.
  // ¿Impacto? Lo que se guarda (value) es siempre lo del modo activo, que es lo que se ve en pantalla.
  const [borradores, setBorradores] = useState<Record<"archivo" | "link", string>>({
    archivo: value.startsWith("/uploads/") ? value : "",
    link: value && !value.startsWith("/uploads/") ? value : "",
  });

  const guardar = (url: string) => {
    setBorradores((b) => ({ ...b, [modo]: url }));
    onChange(url);
  };

  const manejarArchivo = async (archivo: File | undefined) => {
    if (!archivo) return;
    setError(null);

    if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
      setError(t("guiaApoyo.tipoInvalido"));
      return;
    }
    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      setError(t("guiaApoyo.demasiadoGrande"));
      return;
    }

    setSubiendo(true);
    setProgreso(undefined);
    try {
      const url = await subirAdjunto(archivo, {
        permitirDocumentos: true,
        onProgress: setProgreso,
      });
      guardar(url);
    } catch (err) {
      setError(motivoDelServidor(err) ?? t("guiaApoyo.errorSubida"));
    } finally {
      setSubiendo(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const cambiarModo = (nuevoModo: "archivo" | "link") => {
    if (nuevoModo === modo) return;
    setModo(nuevoModo);
    setError(null);
    onChange(borradores[nuevoModo]);
  };

  return (
    <div>
      <label className="mb-2 flex items-center gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
        <FileText className="icon-md" />
        {label}
      </label>

      {/* ¿Qué? "Subir archivo" / "Pegar link" son mutuamente excluyentes —
          mismo patrón role="radiogroup" + role="radio" + aria-checked que
          ya usa el selector de nivel en AuditoriaConjuntoForm.tsx, en vez
          de comunicar cuál está elegido solo con una clase CSS. */}
      <div
        className="mb-2 flex gap-1.5"
        role="radiogroup"
        aria-label={t("guiaApoyo.modeGroupAria")}
      >
        <button
          type="button"
          role="radio"
          aria-checked={modo === "archivo"}
          onClick={() => cambiarModo("archivo")}
          disabled={subiendo}
          className={`cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            modo === "archivo"
              ? "bg-accent-100 text-accent-800 dark:bg-accent-300/10 dark:text-accent-400"
              : "bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-night-field dark:text-gray-400 dark:hover:bg-night-hover"
          }`}
        >
          {t("guiaApoyo.tabUpload")}
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={modo === "link"}
          onClick={() => cambiarModo("link")}
          disabled={subiendo}
          className={`cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
            modo === "link"
              ? "bg-accent-100 text-accent-800 dark:bg-accent-300/10 dark:text-accent-400"
              : "bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-night-field dark:text-gray-400 dark:hover:bg-night-hover"
          }`}
        >
          {t("guiaApoyo.tabLink")}
        </button>
      </div>

      {modo === "link" ? (
        <>
          <input
            type="text"
            value={value}
            onChange={(e) => guardar(e.target.value)}
            onBlur={onBlurEnlace}
            maxLength={ENLACE_MAX_LENGTH}
            placeholder="https://..."
            aria-label={label}
            aria-invalid={!!errorEnlace}
            aria-describedby={errorEnlace ? "guia-apoyo-enlace-error" : undefined}
            className={`w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-sm text-gray-900 dark:bg-night-field dark:text-white ${
              errorEnlace
                ? "focus:outline-none focus:ring-1 border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-400"
                : "focus-ring border-edge focus:border-accent-500 dark:border-night-edge"
            }`}
          />
          {errorEnlace && (
            <p
              id="guia-apoyo-enlace-error"
              className="mt-1 text-sm text-red-600 dark:text-red-300"
              role="alert"
            >
              {errorEnlace}
            </p>
          )}
        </>
      ) : value ? (
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 dark:border-night-line dark:bg-night-field">
          <FileText className="icon-md shrink-0 text-gray-500 dark:text-gray-400" />
          <span className="min-w-0 flex-1 truncate text-xs text-gray-600 dark:text-gray-300">
            {value.split("/").pop()}
          </span>
          <button
            type="button"
            onClick={() => guardar("")}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-400/15"
          >
            <X className="icon-sm" />
            {t("guiaApoyo.quitar")}
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-edge bg-gray-50 px-4 py-3 text-xs font-semibold text-gray-500 transition-colors hover:bg-gray-100 dark:border-night-edge dark:bg-night-field dark:text-gray-400 dark:hover:bg-night-hover">
          {subiendo ? (
            <>
              <Spinner size="sm" tone="current" />
              {t("guiaApoyo.subiendo")}
            </>
          ) : (
            <>
              <Upload className="icon-md" />
              {t("guiaApoyo.seleccionar")}
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            disabled={subiendo}
            onChange={(e) => manejarArchivo(e.target.files?.[0])}
          />
        </label>
      )}
      {subiendo && (
        <ProgressBar value={progreso} label={t("guiaApoyo.subiendo")} className="mt-2" />
      )}
      {error && <p className="mt-1 text-xs text-red-600 dark:text-red-300">{error}</p>}
    </div>
  );
}
