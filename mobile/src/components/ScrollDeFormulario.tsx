import { useEffect, useRef, type Ref } from "react";
import {
  Keyboard,
  ScrollView,
  TextInput,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
} from "react-native";

// Espacio que se deja entre el campo y el borde del teclado (o de arriba) al acomodarlo.
const MARGEN = 24;

// ¿Qué? Un ScrollView para formularios: cuando sale el teclado, desliza lo justo para que el campo que se está
//           escribiendo quede a la vista, encima del teclado.
// ¿Para qué? <EvitarTeclado> achica el espacio disponible, pero eso no desplaza el contenido: en un formulario largo
//           el campo de abajo seguía escondido (los dos «confirmar» del registro, el comentario de soporte; issue #844).
//           Android acomoda el campo al enfocarlo, antes de que el teclado cambie el tamaño, y no vuelve a hacerlo.
// ¿Impacto? Se usa en lugar de ScrollView en todo formulario con campos de texto. Solo mueve el contenido si el campo
//           queda tapado (o arriba del todo): si ya se ve, no hace nada. Se conserva `ref` y cualquier otra propiedad.
//           En Jest no hay teclado real; se comprueba a mano en el teléfono.
export function ScrollDeFormulario({
  ref,
  onLayout,
  onScroll,
  ...props
}: ScrollViewProps & { ref?: Ref<ScrollViewInstance> }) {
  const scroll = useRef<ScrollViewInstance | null>(null);
  const desplazamiento = useRef(0);
  const altoVisible = useRef(0);

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Se espera un momento: el ajuste de <EvitarTeclado> cambia el alto del scroll un instante después del teclado.
    const suscripcion = Keyboard.addListener("keyboardDidShow", () => {
      clearTimeout(espera);
      espera = setTimeout(acomodarCampo, 100);
    });
    return () => {
      clearTimeout(espera);
      suscripcion.remove();
    };

    function acomodarCampo() {
      const campo = TextInput.State.currentlyFocusedInput();
      const contenido = scroll.current?.getInnerViewRef();
      if (!campo || !contenido) return;
      // Se mide dentro del contenido del scroll: la posición no depende de cuánto se haya deslizado.
      campo.measureLayout(
        contenido,
        (_x, y, _ancho, alto) => {
          const arriba = desplazamiento.current;
          const abajo = arriba + altoVisible.current;
          if (y + alto + MARGEN > abajo) {
            scroll.current?.scrollTo({
              y: y + alto + MARGEN - altoVisible.current,
              animated: true,
            });
          } else if (y - MARGEN < arriba) {
            scroll.current?.scrollTo({ y: Math.max(y - MARGEN, 0), animated: true });
          }
        },
        () => {},
      );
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
      onLayout={(evento: LayoutChangeEvent) => {
        altoVisible.current = evento.nativeEvent.layout.height;
        onLayout?.(evento);
      }}
      onScroll={(evento: NativeSyntheticEvent<NativeScrollEvent>) => {
        desplazamiento.current = evento.nativeEvent.contentOffset.y;
        onScroll?.(evento);
      }}
      ref={guardarRef}
      scrollEventThrottle={16}
    />
  );
}
