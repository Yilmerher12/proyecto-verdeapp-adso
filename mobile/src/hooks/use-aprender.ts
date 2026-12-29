// ¿Qué? Carga lecciones, categorías, vistos y la última auditoría cada vez que la pantalla vuelve al frente.
// ¿Para qué? Al regresar del quiz el avance ya sale actualizado.
// ¿Impacto? Solo las lecciones son obligatorias: si falla lo demás, la pantalla se ve sin ese dato.
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import {
  listarCategorias,
  listarContenido,
  listarVistos,
  obtenerRepaso,
  ultimaAuditoria,
  type Auditoria,
  type Categoria,
  type ContenidoEducativo,
  type Repaso,
} from "@/aprender/api";

type Datos = {
  contenido: ContenidoEducativo[];
  categorias: Categoria[];
  vistos: Set<string>;
  auditoria: Auditoria | null | undefined; // undefined: no se pudo saber
  repaso: Repaso | undefined;
};

export function useAprender() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [falloAlActualizar, setFalloAlActualizar] = useState(false);

  const recargar = useCallback(async () => {
    try {
      const [contenido, categorias, vistos, auditoria, repaso] = await Promise.all([
        listarContenido(),
        listarCategorias().catch(() => []),
        listarVistos().catch(() => []),
        ultimaAuditoria().catch(() => undefined),
        obtenerRepaso().catch(() => undefined),
      ]);
      setDatos({ contenido, categorias, vistos: new Set(vistos), auditoria, repaso });
      setError(null);
      setFalloAlActualizar(false);
    } catch (fallo) {
      setError(fallo);
      setFalloAlActualizar(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void recargar();
    }, [recargar]),
  );

  return {
    datos,
    error: datos ? null : error,
    falloAlActualizar: !!datos && falloAlActualizar,
    recargar,
  };
}
