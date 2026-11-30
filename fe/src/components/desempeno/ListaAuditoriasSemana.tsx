/**
 * Archivo: components/desempeno/ListaAuditoriasSemana.tsx
 * ¿Qué? Lista de auditorías (tema, fecha, nivel con ícono y nombre) con un
 *       botón "Ver detalle" que abre el modal de la auditoría.
 * ¿Para qué? Es lo que se ve al tocar una barra de la gráfica (las de esa
 *           semana) y, cuando hay pocos datos, la lista de todo el período.
 * ¿Impacto? No pide datos: PanelDesempeno le pasa las auditorías ya cargadas
 *           (o `null` mientras cargan, o `error`). El detalle de cada una sí
 *           lo pide AuditoriaResultadoModal, igual que en el historial.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ClipboardList } from "lucide-react";
import { NIVELES_DESEMPENO } from "@/config/nivelesDesempeno";
import type { AuditoriaConjunto } from "@/lib/auditoriaConjuntoApi";
import { formatearFechaCreacion } from "@/lib/dateFormat";
import { claveNivel } from "@/lib/desempeno";
import { AuditoriaResultadoModal } from "@/components/dashboard/AuditoriaResultadoModal";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { Button } from "@/components/ui/Button";

interface ListaAuditoriasSemanaProps {
  titulo: string;
  // ¿Qué? undefined = cargando; null = falló la carga.
  auditorias: AuditoriaConjunto[] | null | undefined;
  mensajeVacio: string;
  // ¿Qué? Sin marco propio (borde, fondo, sombra).
  // ¿Para qué? Dentro de la tarjeta única "Mi conjunto" / Desempeño la lista va en una pestaña, no en otra tarjeta.
  sinTarjeta?: boolean;
}

export function ListaAuditoriasSemana({
  titulo,
  auditorias,
  mensajeVacio,
  sinTarjeta = false,
}: ListaAuditoriasSemanaProps) {
  const { t } = useTranslation();
  const [idAbierta, setIdAbierta] = useState<string | null>(null);

  return (
    <section
      aria-label={titulo}
      className={`space-y-3 ${
        sinTarjeta
          ? ""
          : "rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card"
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{titulo}</h2>
        {auditorias && auditorias.length > 0 && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {t("desempeno.semana.cantidad", { count: auditorias.length })}
          </span>
        )}
      </div>

      {auditorias === undefined ? (
        <Esqueleto mensaje={t("common.loading")} variante="filas" cantidad={3} />
      ) : auditorias === null ? (
        <Alert type="error" message={t("desempeno.semana.errorCarga")} />
      ) : auditorias.length === 0 ? (
        <EmptyState icon={ClipboardList} message={mensajeVacio} />
      ) : (
        <ul className="divide-y divide-gray-200 dark:divide-night-line">
          {auditorias.map((a) => {
            const nivel = NIVELES_DESEMPENO[a.nivel_desempeno];
            return (
              <li
                key={a.id_auditoria}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm text-gray-800 dark:text-gray-200">{a.tema_educativo}</p>
                  <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                    {formatearFechaCreacion(a.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${nivel.claseBadge}`}
                  >
                    <nivel.icon className="icon-sm" aria-hidden="true" />
                    {t(claveNivel(a.nivel_desempeno))}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => setIdAbierta(a.id_auditoria)}
                    aria-label={t("desempeno.semana.verDetalleDe", { tema: a.tema_educativo })}
                  >
                    {t("desempeno.semana.verDetalle")}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {idAbierta && (
        <AuditoriaResultadoModal idAuditoria={idAbierta} onClose={() => setIdAbierta(null)} />
      )}
    </section>
  );
}
