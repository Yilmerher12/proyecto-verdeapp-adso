import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { FormularioSoporte } from "@/components/FormularioSoporte";
import { MisNovedades } from "@/components/MisNovedades";
import { Pantalla } from "@/components/Pantalla";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";

type Vista = "escribir" | "mias";

// ¿Qué? Pantalla «Soporte técnico» (se abre desde «Cuenta»): dos pestañas, «Escribir» para enviarle una consulta al
//       equipo de VerdeApp y «Mis novedades» para ver lo enviado y lo que respondieron.
// ¿Para qué? Es el soporte de la web (NovedadesEnviadas.tsx) para Residente, Reciclador y Administrador de Conjunto.
//           El Administrador del Sistema atiende estas consultas en «Solicitudes», no las escribe.
// ¿Impacto? `version` sube cuando se envía una consulta y hace que «Mis novedades» se pida de nuevo.
export default function Soporte() {
  const { t } = useTranslation();
  // ¿Qué? Tocar el aviso de una respuesta abre directo «Mis novedades» (`/soporte?vista=mias`); sin parámetro abre «Escribir».
  const { vista: inicial } = useLocalSearchParams<{ vista?: string }>();
  const [vista, setVista] = useState<Vista>(inicial === "mias" ? "mias" : "escribir");
  const [version, setVersion] = useState(0);

  return (
    <Pantalla sinTeclado>
      <Pestanas
        bajoElTitulo
        activa={vista}
        alElegir={setVista}
        pestanas={[
          { id: "escribir", texto: t("soporte.tabEscribir") },
          { id: "mias", texto: t("soporte.tabMias") },
        ]}
      />
      <ContenidoDePestana clave={vista}>
        {vista === "mias" ? (
          <MisNovedades version={version} />
        ) : (
          <FormularioSoporte alEnviar={() => setVersion((v) => v + 1)} />
        )}
      </ContenidoDePestana>
    </Pantalla>
  );
}
