import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ListaPuntosAcopio } from "@/components/ListaPuntosAcopio";
import { ListaRecicladores } from "@/components/ListaRecicladores";
import { Pantalla } from "@/components/Pantalla";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";

type Vista = "recicladores" | "puntos";

// ¿Qué? La pantalla «Directorio» de la barra del Residente: dos pestañas, «Recicladores» (los de su localidad) y «Puntos de
//       acopio» (las ECA, con buscador y filtro).
// ¿Para qué? Es el `DirectorioPage` de la web (prototipo del Residente, sección 6). Empieza en «Recicladores», como la web.
export default function Directorio() {
  const { t } = useTranslation();
  const [vista, setVista] = useState<Vista>("recicladores");
  return (
    <Pantalla>
      <Pestanas
        bajoElTitulo
        activa={vista}
        alElegir={setVista}
        pestanas={[
          { id: "recicladores", texto: t("directorio.tabs.recyclers") },
          { id: "puntos", texto: t("directorio.tabs.points") },
        ]}
      />
      <ContenidoDePestana clave={vista}>
        {vista === "recicladores" ? <ListaRecicladores /> : <ListaPuntosAcopio rol="residente" />}
      </ContenidoDePestana>
    </Pantalla>
  );
}
