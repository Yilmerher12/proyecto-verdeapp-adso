/**
 * Archivo: components/ui/SelectorConjunto.tsx
 * ¿Qué? Selector para elegir UNO entre «mis conjuntos» (los que la persona ya tiene cargados en la pantalla). Según el ancho
 *       que tenga disponible: pestañas subrayadas si todas caben en una línea, o un botón de ancho completo con el conjunto
 *       actual que abre un panel con buscador y lista. Con un solo conjunto no dibuja nada.
 * ¿Para qué? Issue #775: cada pantalla elegía el conjunto a su manera (pestañas en Agenda y Desempeño, pastillas en el panel
 *           del Reciclador, tarjetas apiladas en el del Administrador de Conjunto) y con muchos conjuntos, o con nombres largos
 *           y poco espacio, las pestañas se apretaban y cortaban los nombres. Es la misma regla que sigue la industria (Material,
 *           Adobe Spectrum): las pestañas deben CABER; si no caben, se convierten en un selector.
 * ¿Impacto? Decide por ancho, no por cantidad: mide cuánto ocuparían todas las pestañas en una línea y lo compara con el ancho
 *           de su contenedor (se recalcula al achicar la ventana o abrir y cerrar el menú lateral). No pide nada al servidor: el
 *           buscador filtra en el navegador la lista que recibe (ignora mayúsculas y tildes). Es distinto de `ConjuntoCombobox`,
 *           que busca en el catálogo completo de Bogotá.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Popover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import { Building, Check, ChevronsUpDown, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Pestanas } from "@/components/ui/Pestanas";

export interface OpcionConjunto {
  id: string;
  nombre: string;
  /** ¿Qué? Algo pequeño junto al nombre (un contador de avisos, un punto de «necesita auditoría»).
   *  ¿Para qué? La pantalla que usa el selector decide qué mostrar; el selector solo lo coloca. */
  marca?: ReactNode;
}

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

// ¿Qué? Desde cuántos conjuntos el panel lleva buscador.
// ¿Para qué? Con pocas opciones buscar estorba más de lo que ayuda; con muchas, es lo más rápido. Es el mismo umbral de la app móvil.
const MIN_CONJUNTOS_CON_BUSCADOR = 6;

// ¿Qué? Clases de la caja del botón y del buscador (mismo estilo que los campos del resto de la app).
const CAJA =
  "focus-ring w-full rounded-xl border border-edge bg-white text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-gray-100";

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
  const raiz = useRef<HTMLDivElement>(null);
  const medida = useRef<HTMLDivElement>(null);
  const [caben, setCaben] = useState(true);

  // ¿Qué? Resumen de lo que cambia el tamaño de las pestañas (nombres y si llevan marca): vuelve a medir solo si cambia.
  const firma = conjuntos.map((c) => `${c.nombre}${c.marca ? "*" : ""}`).join("|");

  // ¿Qué? Compara el ancho que ocuparían todas las pestañas en una línea (la fila invisible de abajo) con el ancho del
  //       contenedor. `useLayoutEffect` mide antes de pintar: así no se ve un parpadeo de pestañas que luego se esconden.
  // ¿Para qué? Decidir por espacio y no por cantidad: con nombres largos tres pestañas ya no caben en un panel angosto.
  // ¿Impacto? `ResizeObserver` vuelve a medir al achicar la ventana o al abrir y cerrar el menú lateral.
  useLayoutEffect(() => {
    const contenedor = raiz.current;
    const fila = medida.current;
    if (!contenedor || !fila) return;
    const medir = () => setCaben(fila.offsetWidth <= contenedor.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(contenedor);
    return () => observador.disconnect();
  }, [firma]);

  if (conjuntos.length <= 1) return null;

  const elegido = conjuntos.find((c) => c.id === activo) ?? conjuntos[0];

  return (
    <div ref={raiz} data-selector-conjunto="raiz" className={`relative w-full ${className}`}>
      {/* ¿Qué? Fila invisible con el ancho natural de las pestañas (el texto sale de un atributo, no de un nodo de texto, para
                no repetir los nombres en la página). Un poco más ancha que la real a propósito: mejor pasar al selector un
                instante antes que apretar las pestañas. */}
      <div
        ref={medida}
        data-selector-conjunto="medida"
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 flex h-0 w-max overflow-hidden"
      >
        {conjuntos.map((c) => (
          <span
            key={c.id}
            data-nombre={c.nombre}
            className={`shrink-0 whitespace-nowrap py-3 pl-4 text-sm font-bold before:content-[attr(data-nombre)] ${c.marca ? "pr-12" : "pr-4"}`}
          />
        ))}
      </div>

      {caben ? (
        <Pestanas
          variante="subrayadas"
          repartidas
          ariaLabel={ariaLabel}
          idBase={idBase}
          idPanel={idPanel}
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
      ) : (
        // ¿Qué? Un botón (no editable) con el conjunto actual; al tocarlo se abre un panel con la lista (y un buscador si hay
        //       muchos). En pantallas angostas el botón ocupa todo el ancho; desde `sm` mide lo que pida el nombre (16 a 28 rem),
        //       para no verse estirado con pocos conjuntos. Es el patrón de los selectores de «espacio de trabajo» (Slack, GitHub).
        // ¿Para qué? Antes era un solo campo que a la vez mostraba el conjunto y dejaba escribir encima: confundía, porque para
        //           buscar había que borrar el nombre actual.
        <Popover className="relative w-full sm:w-fit sm:min-w-64 sm:max-w-[min(100%,28rem)]">
          <PopoverButton
            aria-label={`${ariaLabel}: ${elegido.nombre}`}
            className={`${CAJA} flex cursor-pointer items-center justify-between gap-3 p-2.5 text-left font-semibold`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Building className="icon-md shrink-0 text-accent-600" aria-hidden="true" />
              <span className="truncate">{elegido.nombre}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2 text-xs font-normal text-gray-500 dark:text-gray-400">
              <span className="hidden sm:inline">
                {t("common.selectorConjunto.cantidad", { count: conjuntos.length })}
              </span>
              <ChevronsUpDown className="icon-md" aria-hidden="true" />
            </span>
          </PopoverButton>
          {/* ¿Qué? `anchor` dibuja el panel fuera del contenedor; `--button-width` es su ancho mínimo (puede crecer hasta 32 rem para
                    que se lean los nombres largos): dentro
                    de un modal con scroll no se recorta (como en ConjuntoCombobox). `focus` manda el foco al buscador al abrir. */}
          <PopoverPanel
            focus
            anchor={{ to: "bottom start", gap: 4, padding: 8 }}
            className="z-[80] w-max min-w-(--button-width) max-w-lg overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-night-line dark:bg-night-field"
          >
            {({ close }) => (
              <ListaConBuscador
                conjuntos={conjuntos}
                elegido={elegido}
                conBuscador={conjuntos.length >= MIN_CONJUNTOS_CON_BUSCADOR}
                onCerrar={() => close()}
                onElegir={(id) => {
                  onCambiar(id);
                  close();
                }}
              />
            )}
          </PopoverPanel>
        </Popover>
      )}
    </div>
  );
}

// ¿Qué? El contenido del panel: buscador y lista. Vive aparte para que la búsqueda escrita se borre sola al cerrar el panel
//       (el panel se desmonta al cerrarse) y no quede un filtro viejo la próxima vez.
function ListaConBuscador({
  conjuntos,
  elegido,
  conBuscador,
  onElegir,
  onCerrar,
}: {
  conjuntos: OpcionConjunto[];
  elegido: OpcionConjunto;
  conBuscador: boolean;
  onElegir: (id: string) => void;
  onCerrar: () => void;
}) {
  const { t } = useTranslation();
  const [consulta, setConsulta] = useState("");
  const buscado = simplificar(consulta.trim());
  const visibles = buscado
    ? conjuntos.filter((c) => simplificar(c.nombre).includes(buscado))
    : conjuntos;

  return (
    <Combobox value={elegido} onChange={(c: OpcionConjunto | null) => c && onElegir(c.id)}>
      {/* ¿Qué? Sin buscador, el campo sigue en la página pero invisible (`sr-only`).
          ¿Para qué? Es lo que recibe el foco y las flechas del teclado para recorrer la lista. */}
      <div
        className={
          conBuscador ? "relative border-b border-gray-200 dark:border-night-line" : "sr-only"
        }
      >
        <Search
          className="icon-md pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
          aria-hidden="true"
        />
        {/* ¿Qué? Vacío al abrir (no repite el nombre del conjunto actual): es solo para buscar. */}
        <ComboboxInput
          aria-label={t(
            conBuscador ? "common.selectorConjunto.buscar" : "common.selectorConjunto.lista",
          )}
          className="w-full bg-transparent p-2.5 pl-10 text-gray-900 outline-none placeholder:text-gray-500 dark:text-gray-100 dark:placeholder:text-gray-400"
          displayValue={() => ""}
          onChange={(e) => setConsulta(e.target.value)}
          // ¿Qué? Escape cierra el panel aunque haya texto escrito.
          // ¿Para qué? Con texto en el buscador, el Combobox se quedaba con la tecla y el panel no se cerraba.
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              onCerrar();
            }
          }}
          placeholder={conBuscador ? t("common.selectorConjunto.buscar") : undefined}
        />
      </div>
      <ComboboxOptions static className="max-h-80 overflow-auto py-1">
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
            {({ selected }) => (
              <>
                <span className="min-w-0 break-words">{c.nombre}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {c.marca}
                  {selected && <Check className="icon-sm text-accent-600" aria-hidden="true" />}
                </span>
              </>
            )}
          </ComboboxOption>
        ))}
      </ComboboxOptions>
    </Combobox>
  );
}
