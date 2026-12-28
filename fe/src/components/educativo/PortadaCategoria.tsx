/**
 * Archivo: components/educativo/PortadaCategoria.tsx
 * ¿Qué? La portada de una categoría; sin ella, una imagen genérica de reciclaje.
 * ¿Impacto? Solo dibuja imágenes subidas a VerdeApp (imagenPropiaSegura). Ocupa todo el espacio de su contenedor.
 */
import { Recycle } from "lucide-react";
import { imagenPropiaSegura } from "@/lib/enlaceSeguro";

export function PortadaCategoria({ url }: { url?: string | null }) {
  const portada = imagenPropiaSegura(url);
  return portada ? (
    <img src={portada} alt="" className="h-full w-full object-cover" />
  ) : (
    <span
      className="flex h-full w-full items-center justify-center bg-accent-100 text-accent-700 dark:bg-accent-300/10 dark:text-accent-400"
      aria-hidden="true"
    >
      <Recycle className="icon-lg" />
    </span>
  );
}
