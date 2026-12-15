import { useRef, useState } from "react";

// ¿Qué? Lleva el estado de un envío con archivos: si no ha empezado, cuánto va, si falló o si terminó.
// ¿Para qué? Que cada pantalla muestre «Enviando… 40%», el error y el botón «Reintentar» sin repetir esta lógica.
//           Va junto con subirMultipart (src/api/subida.ts).
// ¿Impacto? `enviar` recibe la función que hace el envío (la pantalla le pasa subirMultipart con sus campos y
//           archivos) y guarda esa misma función: `reintentar` vuelve a ejecutarla tal cual, sin pedirle a la
//           persona que vuelva a elegir las fotos. Mientras sube, un segundo toque no envía otra vez. La pantalla
//           no debe borrar lo escrito si falla: el formulario sigue como estaba.
type Estado = "inactivo" | "subiendo" | "error" | "listo";

export function useSubida<T>() {
  const [estado, setEstado] = useState<Estado>("inactivo");
  const [progreso, setProgreso] = useState<number | null>(null);
  const [error, setError] = useState<unknown>(null);
  const ultimo = useRef<((alProgreso: (porcentaje: number) => void) => Promise<T>) | null>(null);
  const ocupado = useRef(false);

  async function ejecutar(): Promise<T | undefined> {
    const accion = ultimo.current;
    if (!accion || ocupado.current) return undefined;
    ocupado.current = true;
    setEstado("subiendo");
    setProgreso(null);
    setError(null);
    try {
      const resultado = await accion(setProgreso);
      setProgreso(100);
      setEstado("listo");
      return resultado;
    } catch (fallo) {
      setError(fallo);
      setEstado("error");
      return undefined;
    } finally {
      ocupado.current = false;
    }
  }

  return {
    estado,
    progreso,
    error,
    subiendo: estado === "subiendo",
    enviar: (accion: (alProgreso: (porcentaje: number) => void) => Promise<T>) => {
      ultimo.current = accion;
      return ejecutar();
    },
    reintentar: ejecutar,
    // ¿Qué? Vuelve a «no ha empezado» (borra el error y el progreso). Lo usa una pantalla cuando se cierra una ventana de envío
    //       que falló, para que al abrirla otra vez no salga el error de antes.
    reiniciar: () => {
      setEstado("inactivo");
      setProgreso(null);
      setError(null);
    },
  };
}
