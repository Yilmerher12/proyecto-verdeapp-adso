/**
 * Archivo: components/educativo/BusquedasSinResultado.tsx
 * ¿Qué? Lo que los residentes buscaron sin encontrar, para asignarlo a un módulo o descartarlo (issue #961).
 * ¿Para qué? Así el buscador aprende otras formas de pedir una lección, siempre porque una persona lo decide.
 * ¿Impacto? Asignar guarda la palabra en las palabras clave del módulo. Descartar la oculta para siempre.
 */
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { SearchX, Trash2 } from "lucide-react";
import { motivoDelServidor } from "@/api/axios";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { Paginacion } from "@/components/ui/Paginacion";
import { usePaginacion } from "@/hooks/usePaginacion";
import {
  asignarBusqueda,
  descartarBusqueda,
  listarBusquedas,
  type Busqueda,
} from "@/lib/busquedasApi";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";

const TAMANO_PAGINA = 10;

export function BusquedasSinResultado({
  modulos,
  onTotal,
}: {
  modulos: ContenidoEducativo[];
  onTotal?: (total: number) => void;
}) {
  const { t } = useTranslation();
  const p = "adminContenidoEducativo.searches";
  const [items, setItems] = useState<Busqueda[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [falloCarga, setFalloCarga] = useState(false);
  const [elegidos, setElegidos] = useState<Record<string, string>>({});
  const [aDescartar, setADescartar] = useState<Busqueda | null>(null);
  const [enCurso, setEnCurso] = useState(false);
  const paginacion = usePaginacion(TAMANO_PAGINA, total);
  const { offset, irAAnterior } = paginacion;

  const cargar = useCallback(() => {
    listarBusquedas(TAMANO_PAGINA, offset)
      .then((pagina) => {
        setItems(pagina.items);
        setTotal(pagina.total);
        onTotal?.(pagina.total);
        // Al resolver la última de una página, se vuelve a la anterior.
        if (pagina.items.length === 0 && offset > 0) irAAnterior();
      })
      .catch(() => setFalloCarga(true))
      .finally(() => setCargando(false));
  }, [offset, irAAnterior, onTotal]);

  useEffect(cargar, [cargar]);

  const resolver = async (accion: () => Promise<void>) => {
    setEnCurso(true);
    setError(null);
    try {
      await accion();
    } catch (err) {
      setError(motivoDelServidor(err) ?? t(`${p}.saveError`));
    } finally {
      setEnCurso(false);
      setADescartar(null);
      cargar();
    }
  };

  return (
    <div>
      {falloCarga && <Alert type="error" message={t(`${p}.loadError`)} />}
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      <div>
        <p className="px-5 py-4 text-sm text-gray-600 dark:text-gray-300">{t(`${p}.hint`)}</p>
        {cargando && <Esqueleto mensaje={t("common.loading")} variante="filas" />}
        {!cargando && !falloCarga && total === 0 && (
          <div className="px-5 pb-6">
            <EmptyState icon={SearchX} message={t(`${p}.empty`)} />
          </div>
        )}
        <ul>
          {items.map((b) => (
            <li
              key={b.id_busqueda}
              className="flex flex-wrap items-center gap-3 border-t border-gray-100 px-5 py-3 dark:border-night-line"
            >
              <span className="min-w-0 grow basis-40">
                <span className="block break-words text-sm font-bold text-gray-900 dark:text-white">
                  {b.palabra}
                </span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">
                  {t(`${p}.times`, { count: b.veces })}
                </span>
              </span>
              <select
                aria-label={t(`${p}.lessonFor`, { palabra: b.palabra })}
                value={elegidos[b.id_busqueda] ?? ""}
                onChange={(e) =>
                  setElegidos((previos) => ({ ...previos, [b.id_busqueda]: e.target.value }))
                }
                className="focus-ring touch-target-h min-w-0 grow basis-56 cursor-pointer rounded-lg border border-edge bg-white px-3 py-1.5 text-xs text-gray-700 dark:border-night-edge dark:bg-night-panel dark:text-gray-200"
              >
                <option value="">{t(`${p}.chooseLesson`)}</option>
                {modulos.map((m) => (
                  <option key={m.id_contenido} value={m.id_contenido}>
                    {m.titulo_tema}
                  </option>
                ))}
              </select>
              <div className="flex grow gap-2 [&>button]:grow sm:grow-0">
                <Button
                  size="sm"
                  disabled={!elegidos[b.id_busqueda] || enCurso}
                  onClick={() =>
                    resolver(() => asignarBusqueda(b.id_busqueda, elegidos[b.id_busqueda]))
                  }
                >
                  {t(`${p}.assign`)}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={enCurso}
                  onClick={() => setADescartar(b)}
                >
                  {t(`${p}.discard`)}
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {total > TAMANO_PAGINA && (
          <Paginacion
            desde={paginacion.desde}
            hasta={paginacion.hasta}
            total={total}
            pagina={paginacion.pagina}
            totalPaginas={paginacion.totalPaginas}
            puedeAnterior={paginacion.puedeAnterior}
            puedeSiguiente={paginacion.puedeSiguiente}
            onAnterior={paginacion.irAAnterior}
            onSiguiente={paginacion.irASiguiente}
          />
        )}
      </div>

      {aDescartar && (
        <ConfirmModal
          icon={Trash2}
          variant="danger"
          ariaLabel={t(`${p}.discard`)}
          title={t(`${p}.discardTitle`, { palabra: aDescartar.palabra })}
          description={t(`${p}.discardWarning`)}
          confirmLabel={t(`${p}.discardConfirm`)}
          onConfirm={() => resolver(() => descartarBusqueda(aDescartar.id_busqueda))}
          isConfirming={enCurso}
          onClose={() => setADescartar(null)}
        />
      )}
    </div>
  );
}
