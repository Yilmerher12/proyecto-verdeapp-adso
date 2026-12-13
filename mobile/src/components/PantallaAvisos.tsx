import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ListaComunicados } from "@/components/ListaComunicados";
import { Pantalla } from "@/components/Pantalla";
import PantallaEnConstruccion from "@/components/PantallaEnConstruccion";
import { Pestanas } from "@/components/Pestanas";

type Vista = "comunicados" | "sistema";

// ¿Qué? La pantalla «Avisos» de la barra del Residente y del Reciclador: dos pestañas de solo lectura, «Comunicados» (los de su
//       conjunto) y «Del sistema» (los avisos de VerdeApp).
// ¿Para qué? Es la misma pantalla para los dos roles (prototipo del Residente, sección 5, y del Reciclador, sección 5): lo único
//           distinto son los datos, y el nombre del conjunto va en cada tarjeta.
export function PantallaAvisos() {
  const { t } = useTranslation();
  const [vista, setVista] = useState<Vista>("comunicados");
  return (
    <Pantalla>
      <Pestanas
        activa={vista}
        alElegir={setVista}
        pestanas={[
          { id: "comunicados", texto: t("avisos.comunicados") },
          { id: "sistema", texto: t("avisos.delSistema") },
        ]}
      />
      {vista === "comunicados" ? <ListaComunicados /> : <PantallaEnConstruccion />}
    </Pantalla>
  );
}
