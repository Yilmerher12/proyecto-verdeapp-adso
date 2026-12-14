import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { ListaDesvinculaciones } from "@/components/ListaDesvinculaciones";
import { ListaSoporte } from "@/components/ListaSoporte";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { alCambiarSolicitudes, elegirSoporte } from "@/solicitudes/estado";
import type { SoporteItem } from "@/solicitudes/reglas";

type Pestana = "soporte" | "desvinculaciones";

// ¿Qué? «Solicitudes» del Administrador del Sistema: dos pestañas, «Soporte técnico» (las consultas que le escriben los usuarios) y
//       «Desvinculaciones» (los administradores que piden dejar un conjunto).
// ¿Para qué? Es `AdminSolicitudesPage.tsx` de la web (sección 5 del prototipo). Es el destino del aviso «Tienes N solicitudes
//           pendientes» del Inicio y del número sobre el botón de la barra.
// ¿Impacto? Las pestañas van dentro de la lista para desplazarse con ella. Cada pestaña muestra el aviso de lo último que se resolvió (por ejemplo «Solicitud aprobada.»).
export default function Solicitudes() {
  const router = useRouter();
  const { t } = useTranslation();
  const [pestana, setPestana] = useState<Pestana>("soporte");

  // ¿Qué? Si una consulta cambió en su detalle, la lista se pide de nuevo desde el principio (`version` entra en la `clave`) y dice qué pasó.
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(
    () =>
      alCambiarSolicitudes((mensaje) => {
        setVersion((v) => v + 1);
        setAviso(mensaje);
      }),
    [],
  );

  function abrirSoporte(item: SoporteItem) {
    elegirSoporte(item);
    router.push({ pathname: "/admin-sistema/solicitud-soporte", params: { id: item.id } });
  }
  const pestanas = (
    <Pestanas<Pestana>
      activa={pestana}
      alElegir={(id) => {
        setPestana(id);
        setAviso(null);
      }}
      pestanas={[
        { id: "soporte", texto: t("solicitudes.pestanas.soporte") },
        { id: "desvinculaciones", texto: t("solicitudes.pestanas.desvinculaciones") },
      ]}
    />
  );

  return (
    <Pantalla>
      {pestana === "soporte" ? (
        <ListaSoporte alAbrir={abrirSoporte} arriba={pestanas} aviso={aviso} version={version} />
      ) : (
        <ListaDesvinculaciones arriba={pestanas} aviso={aviso} version={version} />
      )}
    </Pantalla>
  );
}
