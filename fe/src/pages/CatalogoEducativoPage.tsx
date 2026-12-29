import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen, Check, ChevronRight, TriangleAlert } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { PortadaCategoria } from "@/components/educativo/PortadaCategoria";
import { AvisoSemana } from "@/components/educativo/AvisoSemana";
import { AyudaAprende } from "@/components/educativo/AyudaAprende";
import { BuscadorLecciones } from "@/components/educativo/BuscadorLecciones";
import { listarHistorial, type AuditoriaConjunto } from "@/lib/auditoriaConjuntoApi";
import { listarCategorias, type Categoria } from "@/lib/categoriasApi";
import {
  listarContenido,
  listarVistos,
  obtenerRepaso,
  type ContenidoEducativo,
  type Repaso,
} from "@/lib/contenidoEducativoApi";
import { agruparPorCategoria, progresoDe, rutaCategoria } from "@/lib/progresoEducativo";

/**
 * ¿Qué? "Aprende a reciclar": ayuda, buscador, aviso de la semana, «Tu avance» y categorías (issue #961).
 * ¿Para qué? Ese es el orden acordado (docs/gestion-proyecto/decisiones/decision-contenido-educativo.md):
 *           primero resolver una duda, después saber qué repasar y por último recorrer los temas.
 * ¿Impacto? Sale del catálogo, las categorías, las lecciones vistas y la última auditoría. Si fallan las
 *           vistas, se ve sin avance; si falla la auditoría, sin el aviso.
 */
export function CatalogoEducativoPage() {
  const { t } = useTranslation();
  const [contenido, setContenido] = useState<ContenidoEducativo[]>([]);
  const [vistos, setVistos] = useState<Set<string>>(new Set());
  const [datos, setDatos] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // `undefined`: cargando o falló; `null`: el conjunto no tiene auditorías.
  const [auditoria, setAuditoria] = useState<AuditoriaConjunto | null | undefined>(undefined);

  const [repaso, setRepaso] = useState<Repaso | undefined>(undefined);

  useEffect(() => {
    obtenerRepaso()
      .then(setRepaso)
      .catch(() => setRepaso(undefined));
    listarContenido()
      .then(setContenido)
      .catch(() => setError(t("catalogoEducativo.loadError")))
      .finally(() => setCargando(false));
    // ¿Impacto? Sin esta respuesta las tarjetas salen sin frase y con la portada genérica.
    listarCategorias()
      .then(setDatos)
      .catch(() => setDatos([]));
    listarVistos()
      .then((ids) => setVistos(new Set(ids)))
      .catch(() => setVistos(new Set()));
    listarHistorial(1, 0)
      .then((pagina) => setAuditoria(pagina.items[0] ?? null))
      .catch(() => setAuditoria(undefined));
  }, [t]);

  const categorias = useMemo(() => agruparPorCategoria(contenido), [contenido]);

  const { vistos: totalVistas, total: totalConQuiz } = progresoDe(contenido, vistos);
  const porcentaje = totalConQuiz ? Math.round((totalVistas / totalConQuiz) * 100) : 0;

  const pendientes = new Set(repaso?.pendientes);

  const tarjeta =
    "rounded-3xl border border-gray-100 bg-white p-6 dark:border-night-line dark:bg-night-card sm:p-8";

  return (
    <div className={`${ANCHO_PAGINA.normal} space-y-8 pt-6 pb-12`}>
      {cargando && (
        <Esqueleto
          mensaje={t("catalogoEducativo.loading")}
          variante="tarjetas"
          cantidad={9}
          alto="h-80"
        />
      )}
      {error && <Alert type="error" message={error} />}

      {!cargando && !error && categorias.length === 0 && (
        <EmptyState icon={BookOpen} message={t("catalogoEducativo.emptyState")} />
      )}

      {!cargando && !error && categorias.length > 0 && (
        <>
          <section aria-labelledby="titulo-aprende" className={`${tarjeta} space-y-4`}>
            <header className="@container flex items-center justify-between gap-3">
              <h1 id="titulo-aprende" className="text-2xl font-bold text-gray-900 dark:text-white">
                {t("catalogoEducativo.title")}
              </h1>
              <AyudaAprende />
            </header>
            <BuscadorLecciones contenido={contenido} />
          </section>

          <div className={`${tarjeta} space-y-6`}>
            {auditoria !== undefined && repaso && (
              <AvisoSemana auditoria={auditoria} contenido={contenido} repaso={repaso} />
            )}
            <section aria-labelledby="titulo-avance" className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 id="titulo-avance" className="text-lg font-bold text-gray-900 dark:text-white">
                  {t("catalogoEducativo.progress.title")}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {t("catalogoEducativo.progress.count", {
                    vistos: totalVistas,
                    total: totalConQuiz,
                  })}
                </p>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-accent-50 dark:bg-accent-300/10"
                role="progressbar"
                aria-valuenow={totalVistas}
                aria-valuemin={0}
                aria-valuemax={totalConQuiz}
                aria-label={t("catalogoEducativo.progress.title")}
              >
                <div
                  className="h-full bg-accent-600 dark:bg-accent-300"
                  style={{ width: `${porcentaje}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {t("catalogoEducativo.progress.hint")}
              </p>
            </section>
          </div>

          <section aria-labelledby="titulo-categorias" className={`${tarjeta} space-y-5`}>
            <h2 id="titulo-categorias" className="text-lg font-bold text-gray-900 dark:text-white">
              {t("catalogoEducativo.categoriesTitle")}
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categorias.map(({ nombre, modulos }) => {
                const categoria = datos.find((c) => c.nombre === nombre);
                const progreso = progresoDe(modulos, vistos);
                return (
                  <Link
                    key={nombre}
                    to={rutaCategoria(nombre)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white transition-transform hover:-translate-y-0.5 dark:border-night-line dark:bg-night-card"
                  >
                    <div
                      className="relative aspect-[2/1] bg-accent-50 dark:bg-accent-300/10"
                      aria-hidden="true"
                    >
                      <PortadaCategoria url={categoria?.url_portada} />
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-5">
                      <span className="text-base font-bold leading-snug text-gray-900 dark:text-white">
                        {nombre}
                      </span>
                      {categoria && (
                        <span className="text-sm text-gray-600 dark:text-gray-300">
                          {categoria.frase}
                        </span>
                      )}
                      <div className="mt-auto space-y-2 pt-3">
                        <div
                          className="h-2 overflow-hidden rounded-full bg-accent-50 dark:bg-accent-300/10"
                          role="progressbar"
                          aria-valuenow={progreso.vistos}
                          aria-valuemin={0}
                          aria-valuemax={progreso.total}
                          aria-label={t("categoriaEducativa.progress", {
                            vistos: progreso.vistos,
                            total: progreso.total,
                          })}
                        >
                          <div
                            className="h-full bg-accent-600 dark:bg-accent-300"
                            style={{
                              width: `${progreso.total ? Math.round((progreso.vistos / progreso.total) * 100) : 0}%`,
                            }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          {modulos.some((m) => pendientes.has(m.id_contenido)) ? (
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800 dark:text-amber-200">
                              <TriangleAlert className="icon-sm" aria-hidden="true" />
                              {t("catalogoEducativo.toReview")}
                            </span>
                          ) : progreso.estado === "completa" ? (
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-700 dark:text-accent-400">
                              <Check className="icon-sm" aria-hidden="true" />
                              {t("categoriaEducativa.complete")}
                            </span>
                          ) : (
                            <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                              {progreso.estado === "sinEmpezar"
                                ? t("categoriaEducativa.notStarted")
                                : t("categoriaEducativa.progress", {
                                    vistos: progreso.vistos,
                                    total: progreso.total,
                                  })}
                            </span>
                          )}
                          <ChevronRight
                            className="icon-md shrink-0 text-accent-700 transition-transform group-hover:translate-x-0.5 dark:text-accent-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
