import type { SymbolViewProps } from "expo-symbols";

// ¿Qué? Qué carpeta de rutas (src/app/residente, reciclador, admin-conjunto o admin-sistema) le corresponde a
//       cada rol, y los botones de la barra de pestañas de cada carpeta.
// ¿Para qué? Es el único lugar donde se decide qué ve cada rol: la guarda de _layout.tsx y las cuatro barras
//           salen de esta tabla. Los botones son los de los prototipos (docs/gestion-proyecto/prototipos/prototipo-*-movil.md).
// ¿Impacto? `ruta` es el nombre del archivo dentro de la carpeta ("index" es el Inicio). Para agregar un botón
//           hay que crear su archivo en la carpeta del rol y anotarlo aquí. `texto` es una clave de es.json y
//           en.json. role_id: 1 Administrador del Sistema, 2 Residente, 3 Reciclador, 4 Administrador de Conjunto.
export type Grupo = "admin-sistema" | "residente" | "reciclador" | "admin-conjunto";

export const GRUPO_POR_ROL: Record<number, Grupo> = {
  1: "admin-sistema",
  2: "residente",
  3: "reciclador",
  4: "admin-conjunto",
};

export type Boton = {
  ruta: string;
  texto: string;
  // ¿Qué? Ícono en iPhone (SF Symbols) y en Android (Material Symbols).
  icono: SymbolViewProps["name"];
};

const INICIO: Boton = {
  ruta: "index",
  texto: "navegacion.inicio",
  icono: { ios: "house", android: "home" },
};

export const BARRAS: Record<Grupo, Boton[]> = {
  residente: [
    INICIO,
    {
      ruta: "avisos",
      texto: "navegacion.avisos",
      icono: { ios: "megaphone", android: "campaign" },
    },
    {
      ruta: "directorio",
      texto: "navegacion.directorio",
      icono: { ios: "person.2", android: "groups" },
    },
    {
      ruta: "aprender",
      texto: "navegacion.aprender",
      icono: { ios: "book", android: "menu_book" },
    },
  ],
  reciclador: [
    INICIO,
    {
      ruta: "auditorias",
      texto: "navegacion.auditorias",
      icono: { ios: "checklist", android: "checklist" },
    },
    {
      ruta: "avisos",
      texto: "navegacion.avisos",
      icono: { ios: "megaphone", android: "campaign" },
    },
    {
      ruta: "puntos",
      texto: "navegacion.puntos",
      icono: { ios: "mappin.and.ellipse", android: "location_on" },
    },
  ],
  "admin-conjunto": [
    INICIO,
    {
      ruta: "comunicados",
      texto: "navegacion.comunicados",
      icono: { ios: "megaphone", android: "campaign" },
    },
    {
      ruta: "agenda",
      texto: "navegacion.agenda",
      icono: { ios: "calendar", android: "calendar_month" },
    },
    {
      ruta: "desempeno",
      texto: "navegacion.desempeno",
      icono: { ios: "chart.bar", android: "bar_chart" },
    },
    {
      ruta: "novedades",
      texto: "navegacion.novedades",
      icono: { ios: "newspaper", android: "newsmode" },
    },
  ],
  "admin-sistema": [
    INICIO,
    {
      ruta: "solicitudes",
      texto: "navegacion.solicitudes",
      icono: { ios: "tray", android: "inbox" },
    },
    {
      ruta: "novedades",
      texto: "navegacion.novedades",
      icono: { ios: "newspaper", android: "newsmode" },
    },
    {
      ruta: "contenido",
      texto: "navegacion.contenido",
      icono: { ios: "book", android: "menu_book" },
    },
    {
      ruta: "puntos",
      texto: "navegacion.puntos",
      icono: { ios: "mappin.and.ellipse", android: "location_on" },
    },
  ],
};

// ¿Qué? Clave de es.json y en.json con el nombre de cada rol (roles.*).
export const TEXTO_DEL_ROL: Record<number, string> = {
  1: "roles.adminSistema",
  2: "roles.residente",
  3: "roles.reciclador",
  4: "roles.adminConjunto",
};
