import { BarraDePestanas } from "@/components/BarraDePestanas";
import { usePendientesSolicitudes } from "@/hooks/use-pendientes-solicitudes";
import { BARRAS } from "@/navegacion/barras";

// ¿Qué? Barra de pestañas de este rol. Los botones se definen en un solo lugar (src/navegacion/barras.ts). `internas` son pantallas de
//       la carpeta que no tienen botón abajo (se abren desde otra pantalla y llevan flecha de volver).
export default function Layout() {
  const pendientes = usePendientesSolicitudes();
  return (
    <BarraDePestanas
      botones={BARRAS["admin-sistema"]}
      insignias={{ solicitudes: pendientes }}
      internas={[
        { ruta: "usuario", texto: "navegacion.usuario" },
        { ruta: "solicitud-soporte", texto: "navegacion.solicitudSoporte" },
        { ruta: "novedad", texto: "navegacion.novedad" },
        { ruta: "nueva-novedad", texto: "navegacion.nuevaNovedad" },
        { ruta: "editar-novedad", texto: "navegacion.editarNovedad" },
        { ruta: "punto", texto: "navegacion.punto" },
        { ruta: "nuevo-punto", texto: "navegacion.nuevoPunto" },
        { ruta: "editar-punto", texto: "navegacion.editarPunto" },
        { ruta: "comentarios-punto", texto: "navegacion.comentariosPunto" },
        { ruta: "invitar-administrador", texto: "navegacion.invitarAdministrador" },
        { ruta: "asignar-conjunto", texto: "navegacion.asignarConjunto" },
        { ruta: "modulo", texto: "navegacion.modulo" },
        { ruta: "calificacion", texto: "navegacion.calificacion" },
      ]}
    />
  );
}
