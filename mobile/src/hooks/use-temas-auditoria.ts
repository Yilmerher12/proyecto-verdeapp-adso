import { useEffect, useRef, useState } from "react";

import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";

type Categoria = components["schemas"]["CategoriaEducativaResponse"];
export type Tema = { id: string; nombre: string };
export type Leccion = { id: string; titulo: string; idTema: string };

// ¿Qué? Los temas que se pueden elegir al auditar: las categorías auditables (`GET /categorias-educativas`).
// ¿Para qué? El campo «Tema relacionado» del formulario de auditoría.
// ¿Impacto? `temas` es `undefined` mientras carga. Si falla deja `error` y `recargar()` vuelve a pedir: sin temas no se puede
//           enviar la auditoría, así que el formulario ofrece «Reintentar» en vez de quedarse con la lista vacía.
export function useTemasAuditoria() {
  const [temas, setTemas] = useState<Tema[] | undefined>(undefined);
  const [error, setError] = useState<unknown>(null);
  const [lecciones, setLecciones] = useState<Leccion[]>([]);
  const pedirRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let activo = true;
    async function pedir() {
      try {
        const { data } = await api.get<Categoria[]>("/api/v1/categorias-educativas");
        if (!activo) return;
        setTemas(
          data
            .filter((c) => c.auditable)
            .map((c) => ({ id: c.id_categoria, nombre: c.nombre_corto ?? c.nombre })),
        );
        setError(null);
      } catch (fallo) {
        if (activo) setError(fallo);
      }
    }
    pedirRef.current = pedir;
    void pedir();
    // Sin lecciones no sale «¿Qué falló?» y la auditoría pide repasar todo el tema.
    api
      .get<components["schemas"]["ContenidoEducativoResponse"][]>("/api/v1/contenido-educativo")
      .then(({ data }) => {
        if (activo) {
          setLecciones(
            data.map((l) => ({
              id: l.id_contenido,
              titulo: l.titulo_tema,
              idTema: l.id_categoria,
            })),
          );
        }
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  return {
    temas,
    lecciones,
    error,
    recargar: () => {
      setError(null);
      return pedirRef.current();
    },
  };
}
