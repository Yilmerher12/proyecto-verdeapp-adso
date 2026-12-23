import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ListaComunicados } from "@/components/ListaComunicados";
import { ListaNovedades } from "@/components/ListaNovedades";
import { Pantalla } from "@/components/Pantalla";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";

type Vista = "comunicados" | "sistema";

// ¿Qué? La pantalla «Avisos» de la barra del Residente y del Reciclador: dos pestañas de solo lectura, «Comunicados» (los de su
//       conjunto) y «Avisos del sistema» (los avisos de VerdeApp).
// ¿Para qué? Es la misma pantalla para los dos roles (prototipo del Residente, sección 5, y del Reciclador, sección 5): lo único
//           distinto son los datos, y el nombre del conjunto va en cada tarjeta.
export function PantallaAvisos() {
  const { t } = useTranslation();
  // ¿Qué? Tocar el aviso de una novedad abre directo «Avisos del sistema» (`/…/avisos?vista=sistema`); sin parámetro abre «Comunicados».
  const { vista: inicial } = useLocalSearchParams<{ vista?: string }>();
  const [vista, setVista] = useState<Vista>(inicial === "sistema" ? "sistema" : "comunicados");
  return (
    <Pantalla>
      <Pestanas
        bajoElTitulo
        activa={vista}
        alElegir={setVista}
        pestanas={[
          { id: "comunicados", texto: t("avisos.comunicados") },
          { id: "sistema", texto: t("avisos.delSistema") },
        ]}
      />
      <ContenidoDePestana clave={vista}>
        {vista === "comunicados" ? <ListaComunicados /> : <ListaNovedades />}
      </ContenidoDePestana>
    </Pantalla>
  );
}
