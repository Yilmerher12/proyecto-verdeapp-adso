// ¿Qué? Colores de la app (tokens de diseño) en dos grupos con los mismos nombres: modo claro y modo oscuro.
// ¿Para qué? Es el único lugar con valores de color de la app, igual que fe/src/index.css en la web.
//           Las pantallas los piden por nombre con useTheme() (theme.card) y nunca escriben un color suelto.
// ¿Impacto? Cambiar un color es tocar una línea aquí. Si se agrega un nombre a `light`, TypeScript
//           obliga a agregarlo también a `dark`. Los valores salen de fe/src/index.css (la escala
//           green, las superficies night-* y edge) y de los grises de Tailwind 4, pasados de oklch a
//           hexadecimal. Los colores de estado se agregan con la primera pantalla que los necesite:
//           `error` y `errorSoft` (el login y los comunicados urgentes), los de aviso `warning*` (la tarjeta del SHUT) y los de nivel `nivel*` (la gráfica de desempeño); los de peligro (`peligro*`, el botón de una acción que borra o quita) y los de éxito (`exito*`, el aviso de «se guardó») llegaron con el botón y el aviso comunes (issue #826).

// ¿Qué? Modo claro ("Páramo Fresco" en la web).
const light = {
  background: "#f4f8f7", // fondo de la pantalla (gray-50)
  card: "#ffffff", // tarjetas
  panel: "#ffffff", // modales y paneles que van encima de todo
  field: "#ffffff", // fondo de los campos de formulario
  inset: "#e9f0ef", // zonas hundidas: fondo de pantalla y filas (gray-100)
  secundario: "#cfe0d9", // relleno del botón secundario: más oscuro que `inset`, para que se vea sobre el fondo de pantalla y sobre una tarjeta
  border: "#dbe5e2", // bordes decorativos (gray-200)
  borderControl: "#7f8f8a", // borde de campos y botones secundarios (edge, 3:1 contra el fondo)
  text: "#101828", // texto principal (gray-900)
  textMuted: "#6a7282", // texto secundario (gray-500)
  accent: "#126749", // botón principal (accent-700)
  onAccent: "#ffffff", // texto sobre el botón principal
  cabecera: "#126749", // cabecera verde de las pantallas sin sesión
  onCabecera: "#ffffff", // título y flecha sobre esa cabecera
  onCabeceraSuave: "#d1fae5", // frase sobre esa cabecera (emerald-100)
  olaInicio: "#1a8a62", // degradado de la ola de la bienvenida, de arriba a la izquierda…
  olaFin: "#0b4a35", // …a abajo a la derecha
  visor: "#000000", // fondo del visor de imágenes (negro, igual en claro y oscuro: así se ve una foto)
  onVisor: "#ffffff", // texto e íconos sobre el visor
  visorControl: "#2b2b2b", // círculo del botón de cerrar del visor
  link: "#126749", // enlaces (accent-700)
  error: "#9f0712", // texto de error (red-800, como el Alert de la web; 7,8:1 sobre el fondo)
  errorSoft: "#fee2e2", // fondo de un aviso urgente (red-100); el texto va en `error`
  peligro: "#b91c1c", // botón de una acción peligrosa, como «Dejar de administrar» (red-700; 6,5:1 con el texto blanco)
  onPeligro: "#ffffff", // texto sobre el botón de peligro
  exito: "#15803d", // ícono y borde del aviso de éxito (green-700)
  exitoSoft: "#dcfce7", // fondo del aviso de éxito (green-100)
  info: "#1d4ed8", // borde y texto de la etiqueta «En revisión» (blue-700; 6,3:1 sobre su fondo)
  infoSoft: "#eff6ff", // fondo de esa etiqueta (blue-50)
  morado: "#7e22ce", // borde, texto y barra de «Convocatoria» (purple-700; 6,6:1 sobre su fondo)
  moradoSoft: "#f3e8ff", // fondo de esa etiqueta (purple-100)
  onExitoSoft: "#14532d", // texto del aviso de éxito (green-900; 9:1 sobre su fondo)
  warning: "#b45309", // botón de aviso, como «Reportar SHUT lleno» (amber-700)
  onWarning: "#ffffff", // texto sobre el botón de aviso
  warningSoft: "#fef3c7", // fondo de una tarjeta de aviso (amber-100)
  onWarningSoft: "#78350f", // texto sobre la tarjeta de aviso (amber-900)
  nivelBueno: "#0f766e", // tramo Bueno de la gráfica de desempeño (teal-700)
  onNivelBueno: "#ffffff", // número dentro del tramo Bueno
  nivelRegular: "#fbbf24", // tramo Regular (amber-400)
  onNivelRegular: "#101828", // número dentro del tramo Regular (gray-900)
  nivelMalo: "#dc2626", // tramo Malo (red-600)
  onNivelMalo: "#ffffff", // número dentro del tramo Malo
};

export type ThemeColors = Record<keyof typeof light, string>;

// ¿Qué? Modo oscuro ("Bosque Andino" en la web).
const dark: ThemeColors = {
  background: "#050a08", // night-base
  card: "#1a2b22", // night-card
  panel: "#20352a", // night-panel
  field: "#223a2d", // night-field
  inset: "#131f19", // night-inset
  secundario: "#2f4d3d", // relleno del botón secundario: más claro que `inset` y que `card`, para que se vea sobre el fondo y sobre una tarjeta
  border: "#3a5a47", // night-line
  borderControl: "#5a8f72", // night-edge
  text: "#e9f0ef", // gray-100
  textMuted: "#99a1af", // gray-400
  accent: "#86d6a6", // accent-300 (menta)
  onAccent: "#0a2018", // accent-950
  cabecera: "#0d3b2a", // verde profundo: el menta de `accent` deslumbra como fondo grande
  onCabecera: "#ffffff",
  onCabeceraSuave: "#d1fae5",
  olaInicio: "#14563d",
  olaFin: "#07261b",
  visor: "#000000", // fondo del visor de imágenes (negro, igual en claro y oscuro: así se ve una foto)
  onVisor: "#ffffff", // texto e íconos sobre el visor
  visorControl: "#2b2b2b", // círculo del botón de cerrar del visor
  link: "#5fbf86", // accent-400
  error: "#ffa2a2", // red-300 (10,4:1 sobre el fondo)
  errorSoft: "#3a1a1a", // red-400 al 15 % sobre la tarjeta oscura
  peligro: "#f87171", // red-400
  onPeligro: "#450a0a", // red-950
  exito: "#4ade80", // green-400
  exitoSoft: "#12301f", // green-400 al 15 % sobre la tarjeta oscura
  info: "#93c5fd", // blue-300
  infoSoft: "#14233a", // blue-400 al 12 % sobre la tarjeta oscura
  morado: "#d8b4fe", // purple-300
  moradoSoft: "#271a3a", // purple-400 al 15 % sobre la tarjeta oscura
  onExitoSoft: "#bbf7d0", // green-200
  warning: "#fcd34d", // amber-300
  onWarning: "#451a03", // amber-950
  warningSoft: "#3a3012", // amber-300 al 15 % sobre la tarjeta oscura
  onWarningSoft: "#fde68a", // amber-200
  nivelBueno: "#2dd4bf", // teal-400: más claro para que se separe del fondo oscuro
  onNivelBueno: "#042f2e", // teal-950
  nivelRegular: "#fbbf24", // amber-400
  onNivelRegular: "#451a03", // amber-950
  nivelMalo: "#f87171", // red-400
  onNivelMalo: "#450a0a", // red-950
};

export const Colors = { light, dark };

// ¿Qué? Las medidas de la app que no cambian con el modo claro u oscuro: la escala de espacios, los radios de las esquinas y los tamaños.
// ¿Para qué? Que el espacio y la forma tengan una sola regla (rediseño #847, issue #859) y no un número suelto en cada pantalla.
// ¿Impacto? Las piezas comunes (Tarjeta, Fila, Boton, BarraDePestanas) las usan. Una pantalla nueva pide `Espacios.m` en vez de escribir 12.
export const Espacios = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;

export const Radios = {
  tarjeta: 16, // tarjeta rellena sin borde
  campo: 8, // campos de formulario, que siguen con borde (el contorno es la señal de dónde se escribe)
  pildora: 999, // botones y etiquetas
} as const;

export const Medidas = {
  alturaTactil: 48, // alto mínimo de un botón (el mínimo táctil es 44)
  iconoBarra: 28, // ícono de la barra inferior
  iconoNivel: 24, // ícono de nivel (carita) en filas y leyendas
  lineaFina: 1, // separador entre filas
  circuloVacio: 72, // círculo suave detrás del ícono de un estado vacío
} as const;
