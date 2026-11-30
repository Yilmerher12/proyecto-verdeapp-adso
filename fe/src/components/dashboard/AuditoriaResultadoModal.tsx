/**
 * Archivo: components/dashboard/AuditoriaResultadoModal.tsx
 * ¿Qué? Detalle completo de una auditoría (RQF-009) — lo que se abre al
 *       hacer clic en "Ver" desde el aviso de AUDITORIA_PUBLICADA, el
 *       historial y la lista de la semana en Desempeño.
 * ¿Para qué? Se lee como una ficha de auditoría: arriba el veredicto (cara,
 *           nivel y conjunto), a la izquierda la evidencia en grande con
 *           flechas sobre la foto, y a la derecha el tema, las observaciones
 *           y quién y cuándo auditó. El nombre del reciclador se muestra a
 *           propósito (decisión del issue #5: es una evaluación en su rol
 *           formal, no un dato de contacto personal que deba ocultarse).
 * ¿Impacto? La foto se ve completa (aspect 4/3, sin recortar) para poder
 *           revisar la evidencia; al tocarla se abre ampliada en un modal
 *           encima (layer="stacked"). Las observaciones largas se cortan a 5
 *           líneas con "Ver más" — el botón solo aparece si el texto no cabe.
 */
import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight, ImageOff, Maximize2 } from "lucide-react";
import { InsigniaAccionImagen } from "@/components/ui/InsigniaAccionImagen";
import { TextoRecortable } from "@/components/ui/TextoRecortable";
import { Modal } from "@/components/ui/Modal";
import { Alert } from "@/components/ui/Alert";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { enlaceAdjuntoSeguro } from "@/lib/enlaceSeguro";
import { obtenerAuditoria, type AuditoriaConjunto } from "@/lib/auditoriaConjuntoApi";
import { NIVELES_DESEMPENO } from "@/config/nivelesDesempeno";
import { tiempoRelativo } from "@/lib/notificaciones";
import { formatearFechaCreacion } from "@/lib/dateFormat";

interface AuditoriaResultadoModalProps {
  /** La pide al servidor por su id (Residente, Admin de Conjunto y Reciclador). */
  idAuditoria?: string;
  /** ¿Qué? La auditoría ya cargada: no se pide al servidor.
   *  ¿Para qué? Issue #619: el Admin del Sistema ya tiene la fila en su tabla, y GET /auditorias-conjunto/{id}
   *            rechaza a ese rol (el servicio solo deja ver la auditoría a quien pertenece al conjunto). */
  auditoria?: AuditoriaConjunto;
  /** ¿Qué? Contenido extra al pie de la ficha (ej. "Contenido recomendado" del Admin del Sistema). */
  pie?: ReactNode;
  onClose: () => void;
}

const CLASE_FLECHA =
  "focus-ring absolute top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/80";

export function AuditoriaResultadoModal({
  idAuditoria,
  auditoria: auditoriaRecibida,
  pie,
  onClose,
}: AuditoriaResultadoModalProps) {
  const { t } = useTranslation();
  const [auditoriaPedida, setAuditoriaPedida] = useState<AuditoriaConjunto | null>(null);
  const [cargando, setCargando] = useState(!auditoriaRecibida);
  const [error, setError] = useState(false);
  const [indice, setIndice] = useState(0);
  const [ampliada, setAmpliada] = useState(false);
  const auditoria = auditoriaRecibida ?? auditoriaPedida;

  useEffect(() => {
    if (auditoriaRecibida || !idAuditoria) return;
    obtenerAuditoria(idAuditoria)
      .then(setAuditoriaPedida)
      .catch(() => setError(true))
      .finally(() => setCargando(false));
  }, [idAuditoria, auditoriaRecibida]);

  // ¿Qué? Solo las fotos cuya ruta pasa enlaceAdjuntoSeguro (issue #400).
  const fotos = auditoria
    ? [auditoria.ruta_evidencia, auditoria.ruta_evidencia_2, auditoria.ruta_evidencia_3].filter(
        (ruta): ruta is string => Boolean(enlaceAdjuntoSeguro(ruta)),
      )
    : [];
  const actual = Math.min(indice, Math.max(fotos.length - 1, 0));
  const cambiarFoto = (paso: number) => setIndice((actual + paso + fotos.length) % fotos.length);

  useEffect(() => {
    if (fotos.length < 2) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") cambiarFoto(-1);
      if (e.key === "ArrowRight") cambiarFoto(1);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  const nivel = auditoria ? NIVELES_DESEMPENO[auditoria.nivel_desempeno] : null;
  const srcActual = enlaceAdjuntoSeguro(fotos[actual]) ?? undefined;
  const contador = t("auditoriaResultado.evidenciaContador", {
    actual: actual + 1,
    total: fotos.length,
  });

  return (
    <Modal onClose={onClose} extraWide aria-label={t("auditoriaResultado.modalTitle")}>
      {cargando && (
        <div className="p-6">
          <Esqueleto mensaje={t("common.loading")} variante="bloque" />
        </div>
      )}
      {error && (
        <div className="p-6">
          <Alert type="error" message={t("auditoriaResultado.errorLoad")} />
        </div>
      )}

      {auditoria && nivel && (
        <div className="overflow-hidden rounded-2xl">
          <div className={`flex items-center gap-4 px-6 py-4 ${nivel.claseBadge}`}>
            <nivel.icon className="icon-xl shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide opacity-80">
                {t("auditoriaResultado.modalTitle")}
              </p>
              <h2 className="text-lg font-bold leading-tight">
                {t(
                  `dashboards.reciclador.auditoria.niveles.${auditoria.nivel_desempeno.toLowerCase()}`,
                )}
              </h2>
              <p className="truncate text-sm">{auditoria.nombre_conjunto}</p>
            </div>
          </div>

          <div className="grid md:grid-cols-[1.4fr_1fr]">
            <div className="p-5">
              {/* ¿Qué? Sin fotos: la foto se borró al pasar el plazo de retención de 6 meses (issue #587).
                  ¿Para qué? Que la ficha no quede con un hueco sin explicación ni falle: el resultado, el tema y las
                            observaciones se conservan y se siguen viendo a la derecha. */}
              {fotos.length === 0 && (
                <div
                  role="status"
                  className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-200 bg-gray-50 px-6 text-center dark:border-night-line dark:bg-night-inset/60"
                >
                  <ImageOff
                    className="icon-xl text-gray-400 dark:text-gray-500"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                    {t("auditoriaResultado.evidenciaNoDisponible")}
                  </p>
                  <p className="max-w-xs text-xs text-gray-500 dark:text-gray-400">
                    {t("auditoriaResultado.evidenciaNoDisponibleAyuda")}
                  </p>
                </div>
              )}
              {fotos.length > 0 && (
                <>
                  <div className="relative overflow-hidden rounded-2xl bg-gray-100 dark:bg-night-line">
                    <button
                      type="button"
                      onClick={() => setAmpliada(true)}
                      aria-label={t("auditoriaResultado.evidenciaAmpliar")}
                      title={t("auditoriaResultado.evidenciaAmpliar")}
                      className="focus-ring relative block aspect-[4/3] w-full cursor-zoom-in"
                    >
                      <img
                        src={srcActual}
                        alt={t("auditoriaResultado.evidenciaAlt")}
                        className="h-full w-full object-contain"
                      />
                      <InsigniaAccionImagen icono={Maximize2} />
                    </button>
                    {fotos.length > 1 && (
                      <>
                        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white">
                          {contador}
                        </span>
                        <button
                          type="button"
                          onClick={() => cambiarFoto(-1)}
                          aria-label={t("auditoriaResultado.fotoAnterior")}
                          title={t("auditoriaResultado.fotoAnterior")}
                          className={`${CLASE_FLECHA} left-3`}
                        >
                          <ChevronLeft className="icon-lg" />
                        </button>
                        <button
                          type="button"
                          onClick={() => cambiarFoto(1)}
                          aria-label={t("auditoriaResultado.fotoSiguiente")}
                          title={t("auditoriaResultado.fotoSiguiente")}
                          className={`${CLASE_FLECHA} right-3`}
                        >
                          <ChevronRight className="icon-lg" />
                        </button>
                      </>
                    )}
                  </div>
                  {fotos.length > 1 && (
                    <div className="mt-3 flex justify-center gap-2">
                      {fotos.map((ruta, i) => (
                        <button
                          key={ruta}
                          type="button"
                          onClick={() => setIndice(i)}
                          aria-label={t("auditoriaResultado.irAFoto", { n: i + 1 })}
                          title={t("auditoriaResultado.irAFoto", { n: i + 1 })}
                          className="flex h-6 w-11 cursor-pointer items-center"
                        >
                          <span
                            className={`h-2 w-full rounded-full ${i === actual ? "bg-accent-600" : "bg-gray-200 dark:bg-night-line"}`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-col gap-4 border-t border-gray-100 p-5 dark:border-night-line md:border-l md:border-t-0">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                  {t("auditoriaResultado.temaLabel")}
                </p>
                <h3 className="mt-0.5 text-base font-bold leading-snug text-gray-900 dark:text-white">
                  {auditoria.tema_educativo}
                </h3>
              </div>

              {auditoria.descripcion && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {t("auditoriaResultado.descripcionLabel")}
                  </p>
                  <TextoRecortable
                    texto={auditoria.descripcion}
                    lineas={5}
                    className="mt-0.5 break-words text-sm text-gray-800 dark:text-gray-200"
                  />
                </div>
              )}

              <dl className="mt-auto grid gap-2 border-t border-gray-100 pt-3 text-sm dark:border-night-line">
                <div className="flex gap-3">
                  <dt className="w-16 shrink-0 text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {t("auditoriaResultado.auditorLabel")}
                  </dt>
                  <dd className="font-semibold text-gray-900 dark:text-white">
                    {auditoria.nombre_reciclador}
                  </dd>
                </div>
                <div className="flex gap-3">
                  <dt className="w-16 shrink-0 text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                    {t("auditoriaResultado.fechaLabel")}
                  </dt>
                  <dd className="text-gray-700 dark:text-gray-300">
                    {formatearFechaCreacion(auditoria.created_at)} (
                    {tiempoRelativo(auditoria.created_at)})
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {pie && <div className="border-t border-gray-100 p-5 dark:border-night-line">{pie}</div>}
        </div>
      )}

      {ampliada && srcActual && (
        <Modal
          onClose={() => setAmpliada(false)}
          layer="stacked"
          wide
          aria-label={t("auditoriaResultado.evidenciaAlt")}
        >
          <div className="relative">
            <img
              src={srcActual}
              alt={t("auditoriaResultado.evidenciaAlt")}
              className="max-h-[80vh] w-full rounded-2xl object-contain"
            />
            {fotos.length > 1 && (
              <>
                <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {contador}
                </span>
                <button
                  type="button"
                  onClick={() => cambiarFoto(-1)}
                  aria-label={t("auditoriaResultado.fotoAnterior")}
                  title={t("auditoriaResultado.fotoAnterior")}
                  className={`${CLASE_FLECHA} left-3`}
                >
                  <ChevronLeft className="icon-lg" />
                </button>
                <button
                  type="button"
                  onClick={() => cambiarFoto(1)}
                  aria-label={t("auditoriaResultado.fotoSiguiente")}
                  title={t("auditoriaResultado.fotoSiguiente")}
                  className={`${CLASE_FLECHA} right-3`}
                >
                  <ChevronRight className="icon-lg" />
                </button>
              </>
            )}
          </div>
        </Modal>
      )}
    </Modal>
  );
}
