import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";

import { AvisoExito } from "@/components/AvisoExito";
import { Desvanecido } from "@/components/Desvanecido";
import { ListaDesvinculaciones } from "@/components/ListaDesvinculaciones";
import { ListaSoporte } from "@/components/ListaSoporte";
import { Pantalla } from "@/components/Pantalla";
import { Pestanas } from "@/components/Pestanas";
import { useAvisoTemporal } from "@/hooks/use-aviso-temporal";
import { pedirDesvinculaciones } from "@/solicitudes/api";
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
  const [aviso, setAviso] = useAvisoTemporal();
  useEffect(
    () =>
      alCambiarSolicitudes((mensaje) => {
        setVersion((v) => v + 1);
        setAviso(mensaje);
      }),
    [setAviso],
  );

  function abrirSoporte(item: SoporteItem) {
    elegirSoporte(item);
    router.push({ pathname: "/admin-sistema/solicitud-soporte", params: { id: item.id } });
  }

  // ¿Qué? Cuántas desvinculaciones esperan respuesta, para el número de su pestaña. Se vuelve a contar al resolver una.
  // ¿Impacto? Si falla, la pestaña queda sin número: la lista ya muestra el error.
  const [desvinculaciones, setDesvinculaciones] = useState(0);
  useEffect(() => {
    pedirDesvinculaciones()
      .then((lista) => setDesvinculaciones(lista.length))
      .catch(() => undefined);
  }, [version]);
  const pestanas = (
    <Pestanas<Pestana>
      bajoElTitulo
      activa={pestana}
      alElegir={(id) => {
        setPestana(id);
        setAviso(null);
      }}
      pestanas={[
        { id: "soporte", texto: t("solicitudes.pestanas.soporte") },
        {
          id: "desvinculaciones",
          texto: [t("solicitudes.pestanas.desvinculaciones"), desvinculaciones || ""]
            .join(" ")
            .trim(),
        },
      ]}
    />
  );

  return (
    <Pantalla>
      {pestanas}
      {aviso ? (
        <Desvanecido>
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <AvisoExito texto={aviso} />
          </View>
        </Desvanecido>
      ) : null}
      {pestana === "soporte" ? (
        <ListaSoporte alAbrir={abrirSoporte} version={version} />
      ) : (
        <ListaDesvinculaciones version={version} />
      )}
    </Pantalla>
  );
}
