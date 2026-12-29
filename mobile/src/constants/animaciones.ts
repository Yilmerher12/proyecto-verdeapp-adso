import { Easing } from "react-native-reanimated";

// ¿Qué? Los tiempos, retrasos y curvas de todas las animaciones de la app, en un solo archivo.
// ¿Para qué? Igual que los colores salen de `theme.ts`: ninguna pantalla escribe una duración suelta (rediseño #847, sección 9.7,
//           issue #860). Cambiar «qué tan rápido sube la hoja» es tocar una línea aquí.
// ¿Impacto? Todo está en milisegundos y entre 100 y 600. Una animación nueva agrega su tiempo aquí y consulta
//           `useReducirMovimiento()`: con «Reducir movimiento» activo no se anima nada y todo aparece de golpe.
export const Tiempos = {
  boton: 100, // el botón se achica mientras se presiona
  desvanecido: 150, // cambio de pestaña (la barra de abajo y las de dentro de una pantalla)
  tarjeta: 250, // cada tarjeta de una lista al aparecer
  hoja: 280, // la hoja inferior al subir y el fondo al oscurecerse
  barra: 600, // cada barra del desempeño al crecer
  salto: 200, // la carita del resultado crece al elegir un nivel
  asienta: 150, // y vuelve a su tamaño
} as const;

// ¿Qué? El destello de color del borde al abrir una auditoría (issue #929). Va aparte de `Tiempos` porque dura más que una transición.
// ¿Qué? El anillo de la nota del quiz (issue #963). Va aparte de `Tiempos` porque dura más que una transición: el número sube a la par.
export const Anillo = {
  espera: 300, // para que la pantalla ya esté a la vista cuando el anillo empiece
  llenado: 1400,
} as const;

export const Destello = {
  aparece: 320,
  seVa: 1280,
} as const;

// ¿Qué? Cuánto se espera entre un elemento y el siguiente cuando aparecen «uno tras otro».
export const Retrasos = {
  tarjeta: 60,
  barra: 80,
} as const;

// ¿Qué? Lo que dura un ciclo completo de algo que se repite sin parar, en ms. Va aparte de `Tiempos` porque no es una transición corta (esas van de 100 a 600).
export const Ciclos = {
  pulso: 1200, // un latido completo del esqueleto de carga (se apaga y se enciende)
} as const;

// ¿Qué? Qué tan transparente queda el esqueleto en lo más bajo de su latido (1 = sólido).
export const Opacidades = {
  esqueleto: 0.45,
} as const;

export const Escalas = {
  boton: 0.97, // tamaño del botón mientras se presiona (1 = normal)
} as const;

export const Distancias = {
  tarjeta: 8, // cuánto suben las tarjetas al aparecer (px)
} as const;

// ¿Qué? Solo las primeras tarjetas de una lista se animan: las de más abajo ya aparecen quietas.
export const MAX_TARJETAS_ANIMADAS = 6;

// ¿Qué? Las curvas: «salida» arranca rápido y frena suave (lo que aparece); «entrada» arranca despacio (lo que se va).
export const Curvas = {
  salida: Easing.out(Easing.cubic),
  entrada: Easing.in(Easing.cubic),
} as const;
