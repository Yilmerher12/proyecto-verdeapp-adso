/**
 * Archivo: components/educativo/CategoriaModal.tsx
 * ¿Qué? Ventana para crear o editar una categoría: nombre y frase obligatorios, portada opcional (issue #959).
 * ¿Impacto? El botón queda deshabilitado sin nombre y frase, o si el nombre ya existe (sin distinguir
 *           mayúsculas ni tildes). El servidor repite las dos validaciones.
 */
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { motivoDelServidor } from "@/api/axios";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ImagenAdjuntaField } from "@/components/ui/ImagenAdjuntaField";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { categoriaDuplicada } from "@/lib/categoriaEducativa";
import { guardarCategoria, type Categoria } from "@/lib/categoriasApi";
import { CATEGORIA_TEXTO_MAX_LENGTH } from "@/lib/validacion";

interface CategoriaModalProps {
  /** Sin categoría, la ventana crea una nueva. */
  categoria?: Categoria;
  categorias: Categoria[];
  onGuardada: () => void;
  onClose: () => void;
}

export function CategoriaModal({
  categoria,
  categorias,
  onGuardada,
  onClose,
}: CategoriaModalProps) {
  const { t } = useTranslation();
  const p = "adminContenidoEducativo.categoryModal";
  const [nombre, setNombre] = useState(categoria?.nombre ?? "");
  const [frase, setFrase] = useState(categoria?.frase ?? "");
  const [portada, setPortada] = useState(categoria?.url_portada ?? "");
  const [errores, setErrores] = useState<{ nombre?: string; frase?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const otras = categorias
    .filter((c) => c.id_categoria !== categoria?.id_categoria)
    .map((c) => c.nombre);
  const repetida = categoriaDuplicada(nombre, otras);
  const errorNombre = repetida ? t(`${p}.duplicate`, { nombre: repetida }) : errores.nombre;
  const incompleto = !nombre.trim() || !frase.trim() || Boolean(repetida);

  const revisar = (campo: "nombre" | "frase", valor: string) =>
    setErrores((previos) => ({
      ...previos,
      [campo]: valor.trim() ? undefined : t(`${p}.required`),
    }));

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (incompleto || guardando) return;
    setGuardando(true);
    setError(null);
    try {
      await guardarCategoria(
        { nombre, frase, url_portada: portada || null },
        categoria?.id_categoria,
      );
      onGuardada();
      onClose();
    } catch (err) {
      setError(motivoDelServidor(err) ?? t("common.saveError"));
      setGuardando(false);
    }
  };

  const titulo = t(categoria ? `${p}.editTitle` : `${p}.newTitle`);
  return (
    <Modal onClose={onClose} closeOnBackdrop={false} aria-label={titulo}>
      <form onSubmit={guardar} className="space-y-4 p-6 sm:p-8" noValidate>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{titulo}</h2>
        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
        <InputField
          label={t(`${p}.name`)}
          name="nombre-categoria"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          onBlur={() => revisar("nombre", nombre)}
          maxLength={CATEGORIA_TEXTO_MAX_LENGTH}
          error={errorNombre}
        />
        <InputField
          label={t(`${p}.phrase`)}
          name="frase-categoria"
          value={frase}
          onChange={(e) => setFrase(e.target.value)}
          onBlur={() => revisar("frase", frase)}
          maxLength={CATEGORIA_TEXTO_MAX_LENGTH}
          placeholder={t(`${p}.phrasePlaceholder`)}
          error={errores.frase}
        />
        <ImagenAdjuntaField label={t(`${p}.cover`)} value={portada} onChange={setPortada} />
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="secondary" fullWidth onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" variant="primary" fullWidth disabled={incompleto || guardando}>
            {guardando ? t("common.saving") : t(categoria ? "common.save" : `${p}.create`)}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
