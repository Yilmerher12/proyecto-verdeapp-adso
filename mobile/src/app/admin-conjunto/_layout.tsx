import { BarraDePestanas } from "@/components/BarraDePestanas";
import { BARRAS } from "@/navegacion/barras";

// ¿Qué? Barra de pestañas de este rol. Los botones se definen en un solo lugar (src/navegacion/barras.ts). `internas` son
//       pantallas de la carpeta que no tienen botón abajo (se abren desde otra pantalla y llevan flecha de volver).
export default function Layout() {
  return (
    <BarraDePestanas
      botones={BARRAS["admin-conjunto"]}
      internas={[
        { ruta: "conjunto", texto: "navegacion.conjunto" },
        { ruta: "editar-conjunto", texto: "navegacion.editarConjunto" },
        { ruta: "invitar-reciclador", texto: "navegacion.invitarReciclador" },
        { ruta: "solicitar-otro-conjunto", texto: "navegacion.solicitarOtroConjunto" },
        { ruta: "comunicado", texto: "navegacion.comunicado" },
        { ruta: "nuevo-comunicado", texto: "navegacion.nuevoComunicado" },
        { ruta: "editar-comunicado", texto: "navegacion.editarComunicado" },
        { ruta: "tema-agenda", texto: "navegacion.temaAgenda" },
        { ruta: "nuevo-tema-agenda", texto: "navegacion.nuevoTemaAgenda" },
      ]}
    />
  );
}
