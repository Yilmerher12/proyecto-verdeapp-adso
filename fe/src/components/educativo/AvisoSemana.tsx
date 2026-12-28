/**
 * Archivo: components/educativo/AvisoSemana.tsx
 * ¿Qué? Aviso de "Aprende a reciclar": verde si la última auditoría del conjunto salió Buena y ámbar «Toca
 *       repasar» si salió Regular o Mala (issue #961).
 * ¿Para qué? Que el Residente sepa que el repaso se debe al desempeño del conjunto y entre directo.
 * ¿Impacto? El aviso se ve siempre, también sin auditorías. «Repasar» abre la primera lección sin ver de la
 *           categoría auditada o, si ya las vio todas, su lista. El icono acompaña al color.
 */
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { AuditoriaConjunto } from "@/lib/auditoriaConjuntoApi";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import { lunesBogota } from "@/lib/dateFormat";
import { destinoDeCategoria, modulosDe } from "@/lib/progresoEducativo";

const CLAVE_NIVEL = { BUENA: "buena", REGULAR: "regular", DEFICIENTE: "deficiente" } as const;

const TONOS = {
  bien: {
    Icono: CircleCheck,
    clase:
      "border-accent-200 bg-accent-50 text-accent-900 dark:border-accent-300/30 dark:bg-accent-300/10 dark:text-accent-100",
  },
  repasar: {
    Icono: TriangleAlert,
    clase:
      "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-300/30 dark:bg-amber-300/10 dark:text-amber-100",
  },
  sinDatos: {
    Icono: Info,
    clase:
      "border-gray-200 bg-white text-gray-700 dark:border-night-line dark:bg-night-card dark:text-gray-300",
  },
};

export function AvisoSemana({
  auditoria,
  contenido,
  vistos,
}: {
  auditoria: AuditoriaConjunto | null;
  contenido: ContenidoEducativo[];
  vistos: Set<string>;
}) {
  const { t } = useTranslation();
  const bien = auditoria?.nivel_desempeno === "BUENA";
  const tono = !auditoria ? TONOS.sinDatos : bien ? TONOS.bien : TONOS.repasar;
  const tema = auditoria?.tema_educativo ?? "";
  const esEstaSemana = !!auditoria && lunesBogota(new Date(auditoria.created_at)) === lunesBogota();
  const hayLecciones = modulosDe(contenido, tema).length > 0;
  const nivel = auditoria
    ? t(`dashboards.reciclador.auditoria.niveles.${CLAVE_NIVEL[auditoria.nivel_desempeno]}`)
    : "";

  return (
    <section
      aria-label={t("avisoSemana.ariaLabel")}
      className={`flex flex-wrap items-center gap-4 rounded-2xl border p-6 ${tono.clase}`}
    >
      <tono.Icono className="icon-lg shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 basis-56">
        {auditoria ? (
          <>
            <p className="text-base font-bold">
              {bien
                ? t(esEstaSemana ? "avisoSemana.good" : "avisoSemana.goodBefore")
                : t("avisoSemana.review", { tema })}
            </p>
            <p className="text-sm">
              {t(esEstaSemana ? "avisoSemana.thisWeek" : "avisoSemana.lastAudit", {
                nivel: nivel.toLowerCase(),
                tema,
              })}
            </p>
          </>
        ) : (
          <p className="text-sm">{t("avisoSemana.noAudit")}</p>
        )}
      </div>
      {auditoria && !bien && hayLecciones && (
        <Link
          to={destinoDeCategoria(contenido, tema, vistos)}
          className="touch-target-h inline-flex items-center rounded-xl bg-accent-700 px-5 py-2 text-sm font-semibold text-white hover:bg-accent-800 dark:bg-accent-300 dark:text-accent-950"
        >
          {t("avisoSemana.action")}
        </Link>
      )}
    </section>
  );
}
