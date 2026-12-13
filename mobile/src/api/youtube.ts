// ¿Qué? Reconoce una dirección de video de YouTube válida y devuelve el enlace limpio para abrirla.
// ¿Para qué? Es `extraerIdDeYoutube` de la web (fe/src/lib/youtube.ts, con la regla de fe/src/lib/validacion.ts): el backend solo
//           guarda enlaces de YouTube y la app debe aceptar exactamente los mismos, nunca una dirección cualquiera.
// ¿Impacto? Solo `https://` y solo estos dominios: youtube.com/watch?v=, youtu.be/, youtube.com/embed/ y
//           youtube-nocookie.com/embed/, con un id de 11 caracteres. Cualquier otra cosa devuelve null y no se muestra el botón.
const REGEX_VIDEO_YOUTUBE =
  /^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube-nocookie\.com\/embed\/)([\w-]{11})/;

export function enlaceDeVideo(url: string | null | undefined): string | null {
  const id = url?.match(REGEX_VIDEO_YOUTUBE)?.[1];
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}
