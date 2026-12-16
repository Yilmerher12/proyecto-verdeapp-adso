import { useEffect, useRef, type Ref } from "react";
import {
  Keyboard,
  ScrollView,
  TextInput,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
} from "react-native";

import { escucharFocoDeCampo } from "@/components/foco-de-campo";

// Espacio que se deja entre el campo y el borde del teclado (o de arriba) al acomodarlo.
const MARGEN = 24;

// ¿Qué? Un ScrollView para formularios: cuando el teclado está abierto y hay un campo enfocado, desliza lo justo para que ese campo
//           quede a la vista, encima del teclado.
// ¿Para qué? <EvitarTeclado> achica el espacio disponible, pero eso no desplaza el contenido: en un formulario largo el campo de
//           abajo seguía escondido (los dos «confirmar» del registro, el comentario de soporte; issue #844). Android acomoda el
//           campo al enfocarlo, antes de que el teclado cambie el tamaño, y no vuelve a hacerlo.
// ¿Impacto? Se usa en lugar de ScrollView en todo formulario con campos de texto. Se acomoda en dos momentos: cuando sale el teclado
//           y cuando se toca otro campo con el teclado ya abierto (CampoDeTexto avisa con foco-de-campo). Todo se mide en
//           coordenadas de la pantalla: el borde de abajo es el menor entre el borde del scroll y la parte de arriba del teclado,
//           así funciona aunque el espacio no se haya achicado. Solo mueve el contenido si el campo queda tapado (o arriba del
//           todo). Se conserva `ref` y las demás propiedades. En Jest no hay teclado real; se comprueba a mano en el teléfono.
export function ScrollDeFormulario({
  ref,
  onScroll,
  ...props
}: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  const scroll = useRef<ScrollViewInstance | null>(null);
  const desplazamiento = useRef(0);
  const tecladoArriba = useRef<number | null>(null);

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Se espera un momento: el ajuste de <EvitarTeclado> cambia el alto del scroll un instante después del teclado.
    const programar = () => {
      clearTimeout(espera);
      espera = setTimeout(acomodarCampo, 100);
    };
    const alSalirTeclado = Keyboard.addListener("keyboardDidShow", (evento) => {
      tecladoArriba.current = evento.endCoordinates.screenY;
      programar();
    });
    const alCerrarTeclado = Keyboard.addListener("keyboardDidHide", () => {
      tecladoArriba.current = null;
    });
    const alEnfocar = escucharFocoDeCampo(programar);
    return () => {
      clearTimeout(espera);
      alSalirTeclado.remove();
      alCerrarTeclado.remove();
      alEnfocar();
    };

    function acomodarCampo() {
      const campo = TextInput.State.currentlyFocusedInput();
      const lista = scroll.current;
      const teclado = tecladoArriba.current;
      if (!campo || !lista || teclado === null) return;
      lista.measureInWindow((_x, listaY, _ancho, listaAlto) => {
        campo.measureInWindow((_cx, campoY, _cAncho, campoAlto) => {
          const borde = Math.min(listaY + listaAlto, teclado);
          if (campoY + campoAlto + MARGEN > borde) {
            lista.scrollTo({
              y: desplazamiento.current + campoY + campoAlto + MARGEN - borde,
              animated: true,
            });
          } else if (campoY - MARGEN < listaY) {
            lista.scrollTo({
              y: Math.max(desplazamiento.current + campoY - MARGEN - listaY, 0),
              animated: true,
            });
          }
        });
      });
    }
  }, []);

  function guardarRef(instancia: ScrollViewInstance | null) {
    scroll.current = instancia;
    if (typeof ref === "function") ref(instancia);
    else if (ref) ref.current = instancia;
  }

  return (
    <ScrollView
      {...props}
      onScroll={(evento: NativeSyntheticEvent<NativeScrollEvent>) => {
        desplazamiento.current = evento.nativeEvent.contentOffset.y;
        onScroll?.(evento);
      }}
      ref={guardarRef}
      scrollEventThrottle={16}
    />
  );
}
