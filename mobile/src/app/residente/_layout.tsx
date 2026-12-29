import { BarraDePestanas } from "@/components/BarraDePestanas";
import { BARRAS } from "@/navegacion/barras";

// ¿Qué? Barra de pestañas de este rol. Los botones se definen en un solo lugar (src/navegacion/barras.ts).
export default function Layout() {
  return (
    <BarraDePestanas
      botones={BARRAS["residente"]}
      internas={[
        { ruta: "desempeno", texto: "navegacion.desempeno" },
        { ruta: "aprender-categoria", texto: "navegacion.aprender" },
        { ruta: "leccion", texto: "navegacion.leccion" },
      ]}
    />
  );
}
