/**
 * Archivo: components/ui/SelectorConjunto.tsx
 * ¿Qué? Selector para elegir UNO entre «mis conjuntos» (los que la persona ya tiene cargados en la pantalla): pestañas
 *       subrayadas si son 4 o menos, y un campo con buscador y lista si son 5 o más. Con un solo conjunto no dibuja nada.
 * ¿Para qué? Issue #775: cada pantalla elegía el conjunto a su manera (pestañas en Agenda y Desempeño, pastillas en el panel
 *           del Reciclador, tarjetas apiladas en el del Administrador de Conjunto) y con 8 o más conjuntos las pestañas cortaban
 *           los nombres y las pastillas ocupaban varias filas.
 * ¿Impacto? No pide nada al servidor: filtra en el navegador la lista que recibe (ignora mayúsculas y tildes). Es distinto de
 *           `ConjuntoCombobox`, que busca en el catálogo completo de Bogotá. El corte (4) vive solo en `MAX_PESTANAS_CONJUNTO`.
 */
import { useState, type ReactNode } from "react";
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react";
import { Building, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Pestanas } from "@/components/ui/Pestanas";

export interface OpcionConjunto {
  id: string;
  nombre: string;
  /** ¿Qué? Algo pequeño junto al nombre (un contador de avisos, un punto de «necesita auditoría»).
   *  ¿Para qué? La pantalla que usa el selector decide qué mostrar; el selector solo lo coloca. */
  marca?: ReactNode;
}

/** ¿Qué? Hasta cuántos conjuntos se dibujan como pestañas; con uno más pasa a la lista con buscador. */
export const MAX_PESTANAS_CONJUNTO = 4;

interface SelectorConjuntoProps {
  conjuntos: OpcionConjunto[];
  /** Id del conjunto elegido. */
  activo: string;
  onCambiar: (id: string) => void;
  /** ¿Qué? Nombre del selector para el lector de pantalla (por ejemplo «Conjunto»). */
  ariaLabel: string;
  /** ¿Qué? Solo con pestañas: ids para enlazarlas con su panel (`aria-labelledby` / `aria-controls`). */
  idBase?: string;
  idPanel?: string;
  className?: string;
}

// ¿Qué? Quita tildes y pasa a minúsculas ("Usaquén" → "usaquen").
// ¿Para qué? Quien escribe "usaquen" sin tilde debe encontrar "Altos de Usaquén".
const simplificar = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function SelectorConjunto({
  conjuntos,
  activo,
  onCambiar,
  ariaLabel,
  idBase,
  idPanel,
  className = "",
}: SelectorConjuntoProps) {
  const { t } = useTranslation();
  const [consulta, setConsulta] = useState("");

  if (conjuntos.length <= 1) return null;

  if (conjuntos.length <= MAX_PESTANAS_CONJUNTO) {
    return (
      <Pestanas
        variante="subrayadas"
        repartidas
        ariaLabel={ariaLabel}
        idBase={idBase}
        idPanel={idPanel}
        className={className}
        activa={activo}
        onCambiar={onCambiar}
        pestanas={conjuntos.map((c) => ({
          id: c.id,
          // ¿Qué? El espacio de adelante separa el nombre de la marca para el lector de pantalla ("Torres 5").
          etiqueta: (
            <>
              {c.nombre}
              {c.marca && <> {c.marca}</>}
            </>
          ),
        }))}
      />
    );
  }

  const elegido = conjuntos.find((c) => c.id === activo) ?? conjuntos[0];
  const buscado = simplificar(consulta.trim());
  const visibles = buscado
    ? conjuntos.filter((c) => simplificar(c.nombre).includes(buscado))
    : conjuntos;

  return (
    <Combobox
      value={elegido}
      onChange={(c: OpcionConjunto | null) => c && onCambiar(c.id)}
      onClose={() => setConsulta("")}
      immediate
    >
      <div className={`relative ${className}`}>
        <Building
          className="icon-md pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-accent-600"
          aria-hidden="true"
        />
        <ComboboxInput
          aria-label={ariaLabel}
          className="focus-ring w-full rounded-xl border border-edge bg-white p-2.5 pl-10 pr-28 font-semibold text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-gray-100"
          displayValue={(c: OpcionConjunto | null) => c?.nombre ?? ""}
          onChange={(e) => setConsulta(e.target.value)}
          placeholder={t("common.selectorConjunto.buscar")}
        />
        {/* ¿Qué? Cuántos conjuntos hay, al final del campo y antes de la flecha. */}
        <span className="pointer-events-none absolute right-10 top-1/2 -translate-y-1/2 text-xs text-gray-500 dark:text-gray-400">
          {t("common.selectorConjunto.cantidad", { count: conjuntos.length })}
        </span>
        <ComboboxButton
          aria-label={ariaLabel}
          className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-gray-500 dark:text-gray-400"
        >
          <ChevronDown className="icon-md" aria-hidden="true" />
        </ComboboxButton>
        {/* ¿Qué? `anchor` dibuja la lista fuera del contenedor, como en ConjuntoCombobox: dentro de un modal con scroll no se recorta. */}
        <ComboboxOptions
          anchor={{ to: "bottom start", padding: 8 }}
          className="z-[80] mt-1 max-h-60 w-(--input-width) overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-night-line dark:bg-night-field"
        >
          {visibles.length === 0 && (
            <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
              {t("common.selectorConjunto.sinResultados")}
            </div>
          )}
          {visibles.map((c) => (
            <ComboboxOption
              key={c.id}
              value={c}
              className="flex cursor-pointer select-none items-center justify-between gap-2 px-4 py-2 text-sm text-gray-900 data-[focus]:bg-accent-50 data-[selected]:font-semibold dark:text-gray-100 dark:data-[focus]:bg-accent-900/30"
            >
              <span className="min-w-0 break-words">{c.nombre}</span>
              {c.marca}
            </ComboboxOption>
          ))}
        </ComboboxOptions>
      </div>
    </Combobox>
  );
}
