/**
 * Archivo: components/ui/ConjuntoComboboxMultiple.tsx
 * ¿Qué? Variante del ConjuntoCombobox que permite elegir VARIOS conjuntos
 *       a la vez, mostrando los ya elegidos como chips removibles.
 * ¿Para qué? InvitarAdminConjuntoForm necesita asignar más de un conjunto
 *           a un mismo Administrador (ver InvitarAdminConjuntoForm.tsx) —
 *           antes era una lista de checkboxes con TODOS los conjuntos, que
 *           no escala a un catálogo real de miles de registros.
 * ¿Impacto? Misma búsqueda con debounce que ConjuntoCombobox, pero el
 *           valor es un arreglo y seleccionar una opción no cierra el
 *           menú, para poder seguir agregando más conjuntos.
 */
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions } from "@headlessui/react";
import { Search, X } from "lucide-react";
import { useConjuntoBusqueda } from "@/hooks/useConjuntoBusqueda";
import { Spinner } from "@/components/ui/Spinner";
import type { ConjuntoOption } from "@/components/ui/ConjuntoCombobox";

interface ConjuntoComboboxMultipleProps {
  value: ConjuntoOption[];
  onChange: (value: ConjuntoOption[]) => void;
  fetchOptions: (query: string) => Promise<ConjuntoOption[]>;
  placeholder?: string;
  loadingLabel?: string;
  emptyLabel?: string;
  /** ¿Qué? Issue #225 — mismo motivo que en ConjuntoCombobox: la etiqueta
   *        visual que acompaña a este campo en el formulario es un <label>
   *        suelto, sin id fijo al que un htmlFor pueda apuntar. */
  ariaLabel?: string;
}

export function ConjuntoComboboxMultiple({
  value,
  onChange,
  fetchOptions,
  placeholder,
  loadingLabel = "Buscando…",
  emptyLabel = "Sin resultados",
  ariaLabel,
}: ConjuntoComboboxMultipleProps) {
  const { setQuery, options, loading } = useConjuntoBusqueda(fetchOptions);

  const quitar = (id: string) => {
    onChange(value.filter((c) => c.id_conjunto_residencial !== id));
  };

  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {value.map((c) => (
            <span
              key={c.id_conjunto_residencial}
              className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2.5 py-1 text-xs font-medium text-accent-800 dark:bg-accent-300/10 dark:text-accent-300"
            >
              {c.nombre_conjunto}
              <button
                type="button"
                onClick={() => quitar(c.id_conjunto_residencial)}
                className="cursor-pointer rounded-full transition-colors hover:bg-accent-100 dark:hover:bg-accent-300/15"
                aria-label={`Quitar ${c.nombre_conjunto}`}
                title={`Quitar ${c.nombre_conjunto}`}
              >
                <X className="icon-sm" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
      {/* ¿Qué? Combobox de Headless UI en modo `multiple`, con value=[] fijo
             (el combobox nunca "recuerda" la selección como texto en el
             input, porque ya la mostramos arriba como chips). */}
      <Combobox multiple value={value} onChange={onChange}>
        <div className="relative">
          <div className="relative">
            <Search
              className="icon-md pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
              aria-hidden="true"
            />
            <ComboboxInput
              className="focus-ring w-full rounded-xl border border-edge bg-white p-2.5 pl-9 text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-gray-100"
              displayValue={() => ""}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              aria-label={ariaLabel}
            />
          </div>
          {/* ¿Qué? Igual que ConjuntoCombobox: `anchor` dibuja la lista fuera del modal (issue #615). */}
          <ComboboxOptions
            anchor={{ to: "bottom start", padding: 8 }}
            className="z-[80] mt-1 max-h-60 w-(--input-width) overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-night-line dark:bg-night-field"
          >
            {loading && (
              <div
                role="status"
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-500 dark:text-gray-400"
              >
                <Spinner size="sm" />
                {loadingLabel}
              </div>
            )}
            {!loading && options.length === 0 && (
              <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">{emptyLabel}</div>
            )}
            {!loading &&
              options.map((c) => (
                <ComboboxOption
                  key={c.id_conjunto_residencial}
                  value={c}
                  className="cursor-pointer select-none px-4 py-2 text-sm text-gray-900 data-[focus]:bg-accent-50 data-[selected]:font-semibold dark:text-gray-100 dark:data-[focus]:bg-accent-900/30"
                >
                  {c.nombre_conjunto}
                  {c.nombre_localidad ? ` — ${c.nombre_localidad}` : ""}
                </ComboboxOption>
              ))}
          </ComboboxOptions>
        </div>
      </Combobox>
    </div>
  );
}
