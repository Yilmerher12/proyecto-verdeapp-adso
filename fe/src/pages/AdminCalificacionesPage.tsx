/**
 * Archivo: pages/AdminCalificacionesPage.tsx
 * ¿Qué? "Calificaciones por conjunto" del Administrador del Sistema (RQF-009). Antes era una pestaña de
 *       "Contenido educativo"; desde el issue #959 tiene su propia opción del menú.
 * ¿Para qué? Ver qué calificó el Reciclador en cada conjunto, con el resumen de la semana en curso.
 * ¿Impacto? Al abrir una calificación, sus lecciones recomendadas llevan a "Contenido educativo".
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Calendar, ClipboardList } from "lucide-react";
import { AuditoriaResultadoModal } from "@/components/dashboard/AuditoriaResultadoModal";
import { CalificacionesPorConjunto } from "@/components/educativo/CalificacionesPorConjunto";
import { ContenidoRecomendadoCalificacion } from "@/components/educativo/ContenidoRecomendadoCalificacion";
import { ANCHO_PAGINA } from "@/config/anchoPagina";
import {
  listarAuditoriasAdmin,
  obtenerResumenSemanaAdmin,
  type AuditoriaAdmin,
  type ResumenSemanaAdmin,
} from "@/lib/auditoriaConjuntoApi";
import { listarContenido, type ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import { lunesBogota, rangoSemanaUTC } from "@/lib/dateFormat";

export function AdminCalificacionesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const p = "adminContenidoEducativo";
  // ¿Qué? La semana de hoy en hora de Bogotá, igual que la corta el backend.
  const semanaActual = useMemo(() => lunesBogota(), []);
  const [resumen, setResumen] = useState<ResumenSemanaAdmin | null>(null);
  const [modulos, setModulos] = useState<ContenidoEducativo[]>([]);
  const [abierta, setAbierta] = useState<AuditoriaAdmin | null>(null);
  // ¿Qué? La fecha de la calificación más reciente: si la semana en curso está vacía, la tabla abre en esa (issue #618).
  const [ultimaFecha, setUltimaFecha] = useState<string | null>(null);
  const [recientesCargadas, setRecientesCargadas] = useState(false);

  useEffect(() => {
    obtenerResumenSemanaAdmin(semanaActual)
      .then(setResumen)
      .catch(() => {});
    listarAuditoriasAdmin({ limit: 1 })
      .then((res) => setUltimaFecha(res.items[0]?.created_at ?? null))
      .catch(() => {})
      .finally(() => setRecientesCargadas(true));
    listarContenido()
      .then(setModulos)
      .catch(() => {});
  }, [semanaActual]);

  const conteos = [
    { valor: resumen?.bueno, texto: t(`${p}.currentWeek.good`) },
    { valor: resumen?.regular, texto: t(`${p}.currentWeek.regular`) },
    { valor: resumen?.malo, texto: t(`${p}.currentWeek.bad`) },
  ];
  const tarjeta =
    "rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-night-line dark:bg-night-card";

  return (
    <div className={`${ANCHO_PAGINA.normal} space-y-6 pt-6`}>
      <div className={`${tarjeta} flex items-center gap-4 p-6`}>
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-100 dark:bg-accent-300/10">
          <ClipboardList className="icon-xl text-accent-700 dark:text-accent-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t(`${p}.ratings.title`)}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
            {t(`${p}.ratings.subtitle`)}
          </p>
        </div>
      </div>

      <div className={`${tarjeta} space-y-3 p-6`}>
        <div className="flex items-center gap-2">
          <Calendar className="icon-md text-accent-600" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {t(`${p}.currentWeek.title`, { rango: rangoSemanaUTC(semanaActual) })}
          </h2>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {conteos.map(({ valor, texto }) => (
            <div key={texto} className="text-center">
              <p className="text-lg font-extrabold text-gray-900 dark:text-white">{valor ?? 0}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{texto}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={`${tarjeta} overflow-hidden`}>
        <CalificacionesPorConjunto
          semanaActual={semanaActual}
          ultimaFecha={ultimaFecha}
          recientesCargadas={recientesCargadas}
          onAbrir={setAbierta}
        />
      </div>

      {abierta && (
        <AuditoriaResultadoModal
          auditoria={abierta}
          onClose={() => setAbierta(null)}
          pie={
            <ContenidoRecomendadoCalificacion
              auditoria={abierta}
              modulos={modulos}
              onAbrirModulo={(id) =>
                navigate("/admin/contenido-educativo", { state: { modulo: id } })
              }
            />
          }
        />
      )}
    </div>
  );
}
