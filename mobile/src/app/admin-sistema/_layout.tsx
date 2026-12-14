import { BarraDePestanas } from "@/components/BarraDePestanas";
import { BARRAS } from "@/navegacion/barras";

// ¿Qué? Barra de pestañas de este rol. Los botones se definen en un solo lugar (src/navegacion/barras.ts). `internas` son pantallas de
//       la carpeta que no tienen botón abajo (se abren desde otra pantalla y llevan flecha de volver).
export default function Layout() {
  return (
    <BarraDePestanas
      botones={BARRAS["admin-sistema"]}
      internas={[
        { ruta: "usuario", texto: "navegacion.usuario" },
        { ruta: "invitar-administrador", texto: "navegacion.invitarAdministrador" },
        { ruta: "asignar-conjunto", texto: "navegacion.asignarConjunto" },
      ]}
    />
  );
}
