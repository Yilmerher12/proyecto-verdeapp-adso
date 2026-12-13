import { ListaPuntosAcopio } from "@/components/ListaPuntosAcopio";
import { Pantalla } from "@/components/Pantalla";

// ¿Qué? La pantalla «Puntos» de la barra del Reciclador: la lista de puntos de acopio (ECA), sin la pestaña de Recicladores.
// ¿Para qué? Ubicar la ECA más cercana a su ruta (prototipo del Reciclador, sección 6). Es la misma lista del Directorio del
//           Residente, con su propio texto en «¿Qué es una ECA?».
export default function Puntos() {
  return (
    <Pantalla>
      <ListaPuntosAcopio rol="reciclador" />
    </Pantalla>
  );
}
