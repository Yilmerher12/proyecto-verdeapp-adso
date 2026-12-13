import { Redirect } from "expo-router";

import { useSesion } from "@/auth/SesionProvider";
import { GRUPO_POR_ROL } from "@/navegacion/barras";

// ¿Qué? Pantalla de la dirección «/»: manda a la persona a la carpeta de su rol (/residente, /reciclador,
//       /admin-conjunto o /admin-sistema).
// ¿Para qué? Cada rol tiene su propia carpeta con direcciones distintas. Si dos roles compartieran direcciones
//           (por ejemplo, las dos con /avisos), la app no sabría a cuál abrir y podía mostrar una pantalla que no
//           corresponde.
// ¿Impacto? Solo se ve con sesión (la guarda está en app/_layout.tsx). Un rol desconocido no ve nada.
export default function Raiz() {
  const { perfil } = useSesion();
  const grupo = perfil ? GRUPO_POR_ROL[perfil.role_id] : undefined;
  return grupo ? <Redirect href={`/${grupo}`} /> : null;
}
