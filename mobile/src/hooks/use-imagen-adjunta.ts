import { useState } from "react";
import { useTranslation } from "react-i18next";

import { mensajeDeSubida, subirMultipart, type ArchivoParaSubir } from "@/api/subida";
import type { components } from "@/api/esquema-api";
import { useSubida } from "@/hooks/use-subida";
import { elegirImagen } from "@/imagenes/selector";

type Adjunto = components["schemas"]["AdjuntoSubidoResponse"];

// ¿Qué? Lleva una imagen adjunta opcional de un formulario: se elige (cámara o galería), se sube en cuanto se elige a
//       `POST /uploads/adjunto` y guarda la dirección (`/uploads/adjuntos/...`) que el formulario envía después.
// ¿Para qué? Es `ImagenAdjuntaField` de la web: la consulta se envía como JSON con `url_imagen`, no con la foto dentro.
//           Lo usan Soporte técnico y, más adelante, los comunicados y novedades.
// ¿Impacto? Mientras sube, `subiendo` es true y el formulario debe apagar su botón de enviar. Si falla, `error` trae el
//           motivo y `reintentar` sube la misma imagen sin elegirla de nuevo. `limpiar` la borra tras enviar.
export function useImagenAdjunta() {
  const { t } = useTranslation();
  const subida = useSubida<Adjunto>();
  const [url, setUrl] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);

  async function subir(hacer: () => Promise<Adjunto | undefined>) {
    const resultado = await hacer();
    if (resultado) setUrl(resultado.url);
  }

  async function elegir(origen: "camara" | "galeria") {
    setAviso(null);
    const elegida = await elegirImagen(origen, false);
    if (elegida.estado === "sinPermiso") setAviso(t("profile.photo.noCameraPermission"));
    if (elegida.estado !== "ok") return;
    const archivo: ArchivoParaSubir = elegida.archivo;
    await subir(() =>
      subida.enviar((alProgreso) =>
        subirMultipart<Adjunto>("/api/v1/uploads/adjunto", {
          archivos: [{ campo: "archivo", archivo }],
          alProgreso,
        }),
      ),
    );
  }

  return {
    url,
    subiendo: subida.subiendo,
    progreso: subida.progreso,
    error: subida.estado === "error" ? mensajeDeSubida(subida.error, t) : aviso,
    fallo: subida.estado === "error",
    elegir,
    reintentar: () => subir(subida.reintentar),
    limpiar: () => {
      setUrl("");
      setAviso(null);
    },
  };
}
