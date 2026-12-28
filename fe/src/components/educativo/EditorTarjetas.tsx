/**
 * Archivo: components/educativo/EditorTarjetas.tsx
 * ¿Qué? La explicación de una lección, escrita por tarjetas: subtítulo, texto con negrita o lista e imagen opcional.
 * ¿Para qué? Que el Administrador no tenga que saber Markdown ni adivinar cómo se partirá un bloque de texto.
 * ¿Impacto? Solo una tarjeta abierta a la vez; el máximo impide agregar, no guardar una lección que ya traía más.
 */

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowUp, Bold, ChevronDown, List, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ImagenAdjuntaField } from "@/components/ui/ImagenAdjuntaField";
import { InputField } from "@/components/ui/InputField";
import { MAX_TARJETAS, tarjetaVacia, type Tarjeta } from "@/lib/leccionFormulario";

export const CLASE_AREA =
  "focus-ring w-full rounded-lg border border-edge bg-gray-50 px-4 py-2.5 text-sm text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-white";

function TextoDeTarjeta({
  tarjeta,
  onChange,
}: {
  tarjeta: Tarjeta;
  onChange: (texto: string) => void;
}) {
  const { t } = useTranslation();
  const p = "adminModulo.cards";
  const ref = useRef<HTMLTextAreaElement>(null);

  const formato = (tipo: "negrita" | "lista") => {
    const area = ref.current;
    if (!area) return;
    const { selectionStart: a, selectionEnd: b, value } = area;
    const inicio = value.lastIndexOf("\n", a - 1) + 1;
    onChange(
      tipo === "negrita"
        ? `${value.slice(0, a)}**${value.slice(a, b) || t(`${p}.boldPlaceholder`)}**${value.slice(b)}`
        : `${value.slice(0, inicio)}${value
            .slice(inicio, b)
            .split("\n")
            .map((linea) => `- ${linea}`)
            .join("\n")}${value.slice(b)}`,
    );
    area.focus();
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" type="button" onClick={() => formato("negrita")}>
          <Bold className="icon-sm" aria-hidden="true" />
          {t(`${p}.bold`)}
        </Button>
        <Button variant="secondary" size="sm" type="button" onClick={() => formato("lista")}>
          <List className="icon-sm" aria-hidden="true" />
          {t(`${p}.list`)}
        </Button>
      </div>
      <textarea
        ref={ref}
        rows={5}
        value={tarjeta.texto}
        onChange={(e) => onChange(e.target.value)}
        aria-label={t(`${p}.text`)}
        placeholder={t(`${p}.text`)}
        className={CLASE_AREA}
      />
    </div>
  );
}

export function EditorTarjetas({
  tarjetas,
  onChange,
}: {
  tarjetas: Tarjeta[];
  onChange: (tarjetas: Tarjeta[]) => void;
}) {
  const { t } = useTranslation();
  const p = "adminModulo.cards";
  const [abierta, setAbierta] = useState<string | null>(tarjetas[0]?.id ?? null);
  const [aQuitar, setAQuitar] = useState<Tarjeta | null>(null);

  const cambiar = (id: string, cambios: Partial<Tarjeta>) =>
    onChange(tarjetas.map((x) => (x.id === id ? { ...x, ...cambios } : x)));
  const mover = (i: number, paso: number) => {
    const copia = [...tarjetas];
    [copia[i], copia[i + paso]] = [copia[i + paso], copia[i]];
    onChange(copia);
  };
  const agregar = () => {
    const nueva = tarjetaVacia();
    onChange([...tarjetas, nueva]);
    setAbierta(nueva.id);
  };

  return (
    <div className="space-y-2">
      {tarjetas.map((tarjeta, i) => {
        const estaAbierta = abierta === tarjeta.id;
        const nombre = tarjeta.titulo.trim() || t(`${p}.untitled`);
        return (
          <div
            key={tarjeta.id}
            className="rounded-xl border border-gray-200 p-3 dark:border-night-line"
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-expanded={estaAbierta}
                onClick={() => setAbierta(estaAbierta ? null : tarjeta.id)}
                className="focus-ring touch-target-h flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg text-left text-sm font-bold text-gray-900 dark:text-white"
              >
                <ChevronDown
                  className={`icon-sm shrink-0 transition-transform ${estaAbierta ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {i + 1}. {nombre}
                </span>
              </button>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={i === 0}
                onClick={() => mover(i, -1)}
                aria-label={t(`${p}.up`, { nombre })}
              >
                <ArrowUp className="icon-sm" aria-hidden="true" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={i === tarjetas.length - 1}
                onClick={() => mover(i, 1)}
                aria-label={t(`${p}.down`, { nombre })}
              >
                <ArrowDown className="icon-sm" aria-hidden="true" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => setAQuitar(tarjeta)}
                aria-label={t(`${p}.remove`, { nombre })}
              >
                <Trash2 className="icon-sm" aria-hidden="true" />
              </Button>
            </div>
            {estaAbierta && (
              <div className="mt-3 space-y-3">
                <InputField
                  label={t(`${p}.subtitle`)}
                  name={`subtitulo-${tarjeta.id}`}
                  value={tarjeta.titulo}
                  maxLength={120}
                  onChange={(e) => cambiar(tarjeta.id, { titulo: e.target.value })}
                />
                <TextoDeTarjeta
                  tarjeta={tarjeta}
                  onChange={(texto) => cambiar(tarjeta.id, { texto })}
                />
                <ImagenAdjuntaField
                  label={t(`${p}.image`)}
                  value={tarjeta.imagen}
                  onChange={(imagen) => cambiar(tarjeta.id, { imagen })}
                />
              </div>
            )}
          </div>
        );
      })}
      <Button
        variant="secondary"
        size="sm"
        type="button"
        onClick={agregar}
        disabled={tarjetas.length >= MAX_TARJETAS}
      >
        <Plus className="icon-sm" aria-hidden="true" />
        {tarjetas.length >= MAX_TARJETAS ? t(`${p}.max`, { max: MAX_TARJETAS }) : t(`${p}.add`)}
      </Button>
      {aQuitar && (
        <ConfirmModal
          icon={Trash2}
          variant="danger"
          ariaLabel={t(`${p}.removeTitle`)}
          title={t(`${p}.removeTitle`)}
          description={t(`${p}.removeWarning`)}
          confirmLabel={t(`${p}.removeConfirm`)}
          onConfirm={() => {
            onChange(tarjetas.filter((x) => x.id !== aQuitar.id));
            setAQuitar(null);
          }}
          onClose={() => setAQuitar(null)}
        />
      )}
    </div>
  );
}
