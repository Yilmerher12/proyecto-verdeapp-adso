import { useEffect, useRef, useState } from "react";

// ¿Qué? Carga una lista de a bloques de 20 (parámetros `limit` y `offset` de los endpoints paginados) y lleva la
//       cuenta de lo que se ve, lo que falta y lo que falló.
// ¿Para qué? Es la regla de listas largas de la app (docs/gestion-proyecto/prototipos/prototipo-navegacion-base-movil.md,
//           sección 5): scroll infinito en vez de páginas numeradas. Lo usa ListaPaginada; sirve solo si una
//           pantalla necesita dibujar la lista a su manera.
// ¿Impacto? `pedir` recibe (limit, offset) y devuelve { items, total }, que es lo que responden todos los endpoints
//           paginados. `clave` identifica los filtros: cuando cambia (otro filtro, otra búsqueda, otro conjunto) la
//           lista se reinicia desde el principio. Una respuesta que llega tarde, de un filtro anterior, se descarta.
//           `activo` (por defecto sí) deja la lista sin pedir nada hasta que valga true: así una pestaña que todavía no se abrió no
//           llama al servidor (issue #843); cada vez que pasa a true pide el primer bloque (quien no quiere repetirlo lo deja en true).
//           Si «cargar más» falla se conserva lo ya visto y solo se marca `errorMas`; si recargar falla y ya hay lista,
//           también se conserva.
export const TAMANO_DEL_BLOQUE = 20;

export type Bloque<T> = { items: T[]; total: number };

export function usePaginado<T>(
  pedir: (limit: number, offset: number) => Promise<Bloque<T>>,
  clave: string,
  activo = true,
) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [errorInicial, setErrorInicial] = useState<unknown>(null);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorMas, setErrorMas] = useState(false);
  const [refrescando, setRefrescando] = useState(false);
  const [intento, setIntento] = useState(0);
  const [claveVista, setClaveVista] = useState(clave);

  const pedirActual = useRef(pedir);
  // ¿Qué? Número de la carga vigente. Si cambia mientras una petición vuela, esa respuesta ya no sirve.
  const generacion = useRef(0);

  useEffect(() => {
    pedirActual.current = pedir;
  });

  // ¿Qué? Al cambiar los filtros se vacía todo antes de dibujar: así nunca se ve la lista vieja con el filtro nuevo.
  if (clave !== claveVista) {
    setClaveVista(clave);
    setItems([]);
    setTotal(0);
    setCargandoInicial(true);
    setErrorInicial(null);
    setCargandoMas(false);
    setErrorMas(false);
  }

  useEffect(() => {
    if (!activo) return;
    const esta = ++generacion.current;
    pedirActual
      .current(TAMANO_DEL_BLOQUE, 0)
      .then((bloque) => {
        if (esta !== generacion.current) return;
        setItems(bloque.items);
        setTotal(bloque.total);
        setErrorInicial(null);
      })
      .catch((error: unknown) => {
        if (esta === generacion.current) setErrorInicial(error);
      })
      .finally(() => {
        if (esta !== generacion.current) return;
        setCargandoInicial(false);
        setRefrescando(false);
      });
  }, [clave, intento, activo]);

  async function cargarMas() {
    if (cargandoInicial || cargandoMas || refrescando || errorInicial || items.length >= total)
      return;
    const esta = generacion.current;
    setCargandoMas(true);
    setErrorMas(false);
    try {
      const bloque = await pedirActual.current(TAMANO_DEL_BLOQUE, items.length);
      if (esta !== generacion.current) return;
      setItems((anteriores) => [...anteriores, ...bloque.items]);
      // Un bloque vacío con «faltan» es una respuesta incoherente: se corta aquí para no pedir sin fin.
      setTotal(bloque.items.length === 0 ? items.length : bloque.total);
    } catch {
      if (esta === generacion.current) setErrorMas(true);
    } finally {
      if (esta === generacion.current) setCargandoMas(false);
    }
  }

  // ¿Qué? «Reintentar» de la pantalla de error, o deslizar hacia abajo: vuelve a pedir el primer bloque.
  function recargar(desdeElDedo = false) {
    if (desdeElDedo) setRefrescando(true);
    else setCargandoInicial(true);
    setIntento((n) => n + 1);
  }

  return {
    items,
    total,
    cargandoInicial,
    errorInicial,
    cargandoMas,
    errorMas,
    refrescando,
    hayMas: items.length < total,
    cargarMas,
    recargar,
  };
}
