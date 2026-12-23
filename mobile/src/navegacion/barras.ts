import {
  BookOpen,
  Calendar,
  ChartColumn,
  House,
  Inbox,
  ListChecks,
  MapPin,
  Megaphone,
  Newspaper,
  Users,
  type LucideIcon,
} from "lucide-react-native";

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
  // ¿Qué? El ícono de la opción: un componente de `lucide-react-native` (el mismo conjunto que la web).
  icono: LucideIcon;
};

const INICIO: Boton = {
  ruta: "index",
  texto: "navegacion.inicio",
  icono: House,
};

export const BARRAS: Record<Grupo, Boton[]> = {
  residente: [
    INICIO,
    {
      ruta: "avisos",
      texto: "navegacion.avisos",
      icono: Megaphone,
    },
    {
      ruta: "directorio",
      texto: "navegacion.directorio",
      icono: Users,
    },
    {
      ruta: "aprender",
      texto: "navegacion.aprender",
      icono: BookOpen,
    },
  ],
  reciclador: [
    INICIO,
    {
      ruta: "auditorias",
      texto: "navegacion.auditorias",
      icono: ListChecks,
    },
    {
      ruta: "avisos",
      texto: "navegacion.avisos",
      icono: Megaphone,
    },
    {
      ruta: "puntos",
      texto: "navegacion.puntos",
      icono: MapPin,
    },
  ],
  "admin-conjunto": [
    INICIO,
    {
      ruta: "comunicados",
      texto: "navegacion.comunicados",
      icono: Megaphone,
    },
    {
      ruta: "agenda",
      texto: "navegacion.agenda",
      icono: Calendar,
    },
    {
      ruta: "desempeno",
      texto: "navegacion.desempeno",
      icono: ChartColumn,
    },
    {
      ruta: "novedades",
      texto: "navegacion.novedades",
      icono: Newspaper,
    },
  ],
  "admin-sistema": [
    INICIO,
    {
      ruta: "solicitudes",
      texto: "navegacion.solicitudes",
      icono: Inbox,
    },
    {
      ruta: "novedades",
      texto: "navegacion.novedades",
      icono: Newspaper,
    },
    {
      ruta: "contenido",
      texto: "navegacion.contenido",
      icono: BookOpen,
    },
    {
      ruta: "puntos",
      texto: "navegacion.puntos",
      icono: MapPin,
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
