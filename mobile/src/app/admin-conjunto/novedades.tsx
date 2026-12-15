import { ListaNovedades } from "@/components/ListaNovedades";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? Pantalla «Novedades» del Administrador de Conjunto: la lista de avisos de VerdeApp para todos, sin pestañas.
// ¿Para qué? Es la sección 7 del prototipo. Este rol no lee comunicados (los publica), así que no hay pestaña «Comunicados» como en
//           «Avisos» del Residente y del Reciclador; es la misma lista «Avisos del sistema» (`ListaNovedades`, issue #790).
// ¿Impacto? Es solo lectura. El aviso de una novedad en la campana abre esta pantalla (ver `notificaciones/ruta.ts`).
export default function Novedades() {
  return (
    <Pantalla>
      <ListaNovedades />
    </Pantalla>
  );
}
