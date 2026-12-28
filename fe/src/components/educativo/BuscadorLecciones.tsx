/**
 * Archivo: components/educativo/BuscadorLecciones.tsx
 * ¿Qué? Campo de búsqueda de "Aprende a reciclar" y sus resultados (issue #961).
 * ¿Impacto? Una búsqueda sin resultado se reporta cuando la persona deja de escribir, una vez por palabra y sin
 *           decir quién fue. Si el reporte falla, no se avisa: no cambia nada para quien busca.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, Search } from "lucide-react";
import { registrarBusqueda } from "@/lib/busquedasApi";
import { BUSQUEDA_MINIMA, buscarLecciones } from "@/lib/buscadorLecciones";
import type { ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import { rutaLeccion } from "@/lib/progresoEducativo";

const ESPERA_REPORTE_MS = 1500;

export function BuscadorLecciones({ contenido }: { contenido: ContenidoEducativo[] }) {
  const { t } = useTranslation();
  const [busqueda, setBusqueda] = useState("");
  const buscando = busqueda.trim().length >= BUSQUEDA_MINIMA;
  const resultados = buscando ? buscarLecciones(contenido, busqueda) : [];
  const reportadas = useRef(new Set<string>());
  const sinResultado =
    buscando && contenido.length > 0 && resultados.length === 0 ? busqueda.trim() : "";

  useEffect(() => {
    if (!sinResultado || reportadas.current.has(sinResultado.toLowerCase())) return;
    // ¿Para qué? Esperar evita reportar «ico» e «icop» mientras todavía se está escribiendo «icopor».
    const espera = setTimeout(() => {
      reportadas.current.add(sinResultado.toLowerCase());
      registrarBusqueda(sinResultado).catch(() => undefined);
    }, ESPERA_REPORTE_MS);
    return () => clearTimeout(espera);
  }, [sinResultado]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search
          className="icon-md pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          aria-hidden="true"
        />
        <input
          type="search"
          value={busqueda}
          maxLength={60}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label={t("catalogoEducativo.search.label")}
          placeholder={t("catalogoEducativo.search.placeholder")}
          className="focus-ring w-full rounded-lg border border-edge bg-white py-3 pl-12 pr-5 text-base text-gray-900 dark:border-night-edge dark:bg-night-panel dark:text-gray-100"
        />
      </div>
      <div aria-live="polite">
        {buscando && (
          <div className="rounded-2xl border border-gray-100 bg-white px-5 py-2 dark:border-night-line dark:bg-night-card">
            {resultados.length === 0 ? (
              <p className="py-2 text-sm text-gray-600 dark:text-gray-300">
                {t("catalogoEducativo.search.empty", { busqueda: busqueda.trim() })}
              </p>
            ) : (
              <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto dark:divide-night-line">
                {resultados.map((m) => (
                  <li key={m.id_contenido}>
                    <Link
                      to={rutaLeccion(m.id_contenido)}
                      className="flex items-center gap-3 py-3 hover:underline"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-gray-900 dark:text-white">
                          {m.titulo_tema}
                        </span>
                        <span className="block text-sm text-gray-500 dark:text-gray-400">
                          {m.modulo_categoria}
                        </span>
                      </span>
                      <ChevronRight
                        className="icon-md shrink-0 text-accent-700 dark:text-accent-400"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
