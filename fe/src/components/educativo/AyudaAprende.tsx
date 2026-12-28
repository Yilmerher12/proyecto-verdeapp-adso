/**
 * Archivo: components/educativo/AyudaAprende.tsx
 * ¿Qué? Botón «¿Cómo funciona?» y su ventana con tres pasos (issue #961).
 * ¿Impacto? El video de ayuda y el paso del quiz se agregan cuando existan (issue #960).
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CircleHelp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

const PASOS = ["step1", "step2", "step3"] as const;

export function AyudaAprende() {
  const { t } = useTranslation();
  const [abierta, setAbierta] = useState(false);
  const titulo = t("catalogoEducativo.help.title");

  return (
    <>
      <Button variant="secondary" onClick={() => setAbierta(true)}>
        <CircleHelp className="icon-md" aria-hidden="true" />
        <span className="@max-lg:sr-only">{titulo}</span>
      </Button>
      {abierta && (
        <Modal onClose={() => setAbierta(false)} aria-label={titulo}>
          <div className="space-y-4 p-6 sm:p-8">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{titulo}</h2>
            <ol className="space-y-4 text-base text-gray-700 dark:text-gray-300">
              {PASOS.map((paso, i) => (
                <li key={paso} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-50 text-sm font-bold text-accent-700 dark:bg-accent-300/10 dark:text-accent-300"
                  >
                    {i + 1}
                  </span>
                  {t(`catalogoEducativo.help.${paso}`)}
                </li>
              ))}
            </ol>
            <Button fullWidth onClick={() => setAbierta(false)}>
              {t("catalogoEducativo.help.close")}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
