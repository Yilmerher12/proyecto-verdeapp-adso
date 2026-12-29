/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Archivo: components/AuditoriaConjuntoForm.tsx
 * ¿Qué? Formulario para que el Reciclador audite el desempeño de
 *       separación de residuos de un conjunto (RQF-009).
 * ¿Para qué? Nivel de desempeño (Bueno/Regular/Malo, con ícono/color), tema
 *           relacionado del catálogo educativo, descripción opcional, y
 *           entre 1 y 3 fotos de evidencia — la calificación nunca se
 *           apoya solo en la palabra del reciclador.
 * ¿Impacto? Es el primer formulario de la app que sube archivos — usa
 *           FormData/multipart en vez de JSON (ver auditoriaConjuntoApi.ts).
 */
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Camera, ClipboardCheck, Plus, X } from "lucide-react";
import { Spinner } from "@/components/ui/Spinner";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Alert } from "@/components/ui/Alert";
import {
  crearAuditoria,
  type AuditoriaConjunto,
  type NivelDesempeno,
} from "@/lib/auditoriaConjuntoApi";
import { NIVELES_DESEMPENO, ORDEN_NIVELES_SELECCIONABLES } from "@/config/nivelesDesempeno";
import { listarCategorias, type Categoria } from "@/lib/categoriasApi";
import { listarContenido, type ContenidoEducativo } from "@/lib/contenidoEducativoApi";
import { ContadorCaracteres } from "@/components/ui/ContadorCaracteres";
import { AUDITORIA_DESCRIPCION_MAX_LENGTH } from "@/lib/validacion";
import { Button } from "@/components/ui/Button";

const MAXIMO_FOTOS = 3;

// ¿Qué? Una foto elegida junto con su enlace de vista previa (blob:).
// ¿Para qué? Antes eran dos listas separadas (evidencias y previews) que se actualizaban en
//           momentos distintos: al quitar una foto, por un instante tenían distinta cantidad
//           de elementos y el formulario se caía (defecto D-36).
// ¿Impacto? Foto y enlace viajan en el mismo par, así que nunca pueden quedar desfasados.
interface FotoEvidencia {
  archivo: File;
  url: string;
}

interface ConjuntoOption {
  id_conjunto_residencial: string;
  nombre_conjunto: string;
}

interface AuditoriaConjuntoFormProps {
  conjuntos: ConjuntoOption[];
  conjuntoPreseleccionado?: string;
  onClose: () => void;
  onSuccess: (auditoria: AuditoriaConjunto) => void;
}

export function AuditoriaConjuntoForm({
  conjuntos,
  conjuntoPreseleccionado,
  onClose,
  onSuccess,
}: AuditoriaConjuntoFormProps) {
  const { t } = useTranslation();

  const [idConjunto, setIdConjunto] = useState<string | "">(
    conjuntoPreseleccionado ?? (conjuntos.length === 1 ? conjuntos[0].id_conjunto_residencial : ""),
  );
  const [nivel, setNivel] = useState<NivelDesempeno | null>(null);
  const [temas, setTemas] = useState<Categoria[]>([]);
  const [tema, setTema] = useState("");
  const [lecciones, setLecciones] = useState<ContenidoEducativo[]>([]);
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const [descripcion, setDescripcion] = useState("");
  const [fotos, setFotos] = useState<FotoEvidencia[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [error, setError] = useState<string | null>(null);
  // ¿Qué? Issue #9 (hallazgo U10 de la auditoría) — la calificación se
  //       enviaba directo al hacer clic, sin confirmar, pese a ser una
  //       acción de una sola vía (no hay endpoint para editar una auditoría
  //       ya creada).
  const [confirmando, setConfirmando] = useState(false);

  // ¿Qué? Guarda siempre la lista de fotos más reciente en una variable que no provoca
  //       que el formulario se vuelva a ejecutar (useRef), y al cerrar el formulario
  //       libera los enlaces (revokeObjectURL) de las fotos que quedaban.
  // ¿Para qué? Cuando el formulario se cierra, React descarta la lista `fotos`, pero la
  //           memoria que el navegador reservó para cada enlace sigue ocupada hasta que
  //           se cierra la pestaña. La limpieza necesita leer la lista final, por eso la
  //           copia en la variable.
  // ¿Impacto? Sin esto, cada auditoría abierta dejaba memoria reservada sin uso.
  const fotosRef = useRef<FotoEvidencia[]>([]);
  useEffect(() => {
    fotosRef.current = fotos;
  }, [fotos]);
  useEffect(() => {
    return () => fotosRef.current.forEach((foto) => URL.revokeObjectURL(foto.url));
  }, []);

  // ¿Qué? El enlace de vista previa se crea aquí, en el momento en que el usuario elige
  //       la foto, y solo para las fotos que caben (máximo 3).
  // ¿Para qué? Crear un enlace reserva memoria del navegador: es una acción, y el lugar
  //           correcto para una acción es la respuesta a un clic, no el cálculo de la pantalla.
  // ¿Impacto? No se crean enlaces para fotos que se descartan por pasar del máximo.
  const agregarFotos = (archivos: File[]) => {
    const nuevas = archivos
      .slice(0, MAXIMO_FOTOS - fotos.length)
      .map((archivo) => ({ archivo, url: URL.createObjectURL(archivo) }));
    if (nuevas.length === 0) return;
    setFotos((prev) => [...prev, ...nuevas]);
  };

  const quitarFoto = (indice: number) => {
    URL.revokeObjectURL(fotos[indice].url);
    setFotos((prev) => prev.filter((_, i) => i !== indice));
  };

  // ¿Qué? Los temas son las categorías del catálogo que se pueden observar en una visita (`auditable`, RQF-013).
  useEffect(() => {
    listarCategorias()
      .then((categorias) => setTemas(categorias.filter((c) => c.auditable)))
      .catch(() => setTemas([]));
    // Sin lecciones no sale «¿Qué falló?» y la auditoría pide repasar todo el tema.
    listarContenido()
      .then(setLecciones)
      .catch(() => setLecciones([]));
  }, []);

  const leccionesDelTema = lecciones.filter((l) => l.id_categoria === tema);

  const nombreTema = (id: string) => {
    const categoria = temas.find((c) => c.id_categoria === id);
    return categoria?.nombre_corto ?? categoria?.nombre ?? "";
  };

  // ¿Qué? Mismas condiciones que ya revisaba "enviar" al hacer clic, pero
  //       calculadas ANTES, para deshabilitar el botón en vez de dejar que
  //       el reciclador se entere del campo que falta después de intentar.
  const formularioIncompleto = !idConjunto || !nivel || !tema || fotos.length === 0;

  const intentarEnviar = () => {
    setError(null);
    if (!idConjunto) {
      setError(t("dashboards.reciclador.auditoria.validation.conjunto"));
      return;
    }
    if (!nivel) {
      setError(t("dashboards.reciclador.auditoria.validation.nivel"));
      return;
    }
    if (!tema) {
      setError(t("dashboards.reciclador.auditoria.validation.tema"));
      return;
    }
    if (fotos.length === 0) {
      setError(t("dashboards.reciclador.auditoria.validation.evidencia"));
      return;
    }
    setConfirmando(true);
  };

  const enviar = async () => {
    if (!nivel) return;
    setConfirmando(false);
    setEnviando(true);
    setProgreso(0);
    try {
      const auditoria = await crearAuditoria(
        {
          id_conjunto_residencial: idConjunto,
          nivel_desempeno: nivel,
          id_categoria: tema,
          descripcion: descripcion.trim() || undefined,
          evidencias: fotos.map((foto) => foto.archivo),
          ids_contenido: nivel === "BUENA" ? [] : marcadas,
        },
        setProgreso,
      );
      onSuccess(auditoria);
    } catch (err: any) {
      // ¿Qué? Antes de esto, un timeout (subida colgada) llegaba aquí sin
      //       "err?.response" (axios no recibe respuesta del servidor si
      //       nunca llegó a responder) — caía siempre en el mensaje
      //       genérico, sin decirle al reciclador que fue justo un
      //       problema de conexión/tiempo, no del contenido del formulario.
      const esTimeout = err?.code === "ECONNABORTED";
      setError(
        esTimeout
          ? t("dashboards.reciclador.auditoria.errorTimeout")
          : err.message || t("dashboards.reciclador.auditoria.errorDefault"),
      );
    } finally {
      setEnviando(false);
      setProgreso(0);
    }
  };

  return (
    <Modal
      onClose={onClose}
      wide
      closeOnBackdrop={false}
      aria-label={t("dashboards.reciclador.auditoria.modalTitle")}
    >
      {/* ¿Qué? Franja de color arriba del modal que toma el color del nivel elegido.
          ¿Para qué? Confirmar de un vistazo qué nivel quedó marcado, sin pintar todo el modal
                    (el resto del formulario necesita su propio contraste, sobre todo en modo oscuro).
          ¿Impacto? Es solo decorativa (aria-hidden): el nivel también se dice con texto y con la carita. */}
      <div
        aria-hidden="true"
        className={`h-1.5 rounded-t-2xl transition-colors ${nivel ? NIVELES_DESEMPENO[nivel].claseMuestra : "bg-transparent"}`}
      />
      <div className="p-6">
        <h3 className="mb-1 text-base font-bold text-gray-900 dark:text-white">
          {t("dashboards.reciclador.auditoria.modalTitle")}
        </h3>
        <p className="mb-5 text-xs text-gray-500 dark:text-gray-400">
          {t("dashboards.reciclador.auditoria.modalSubtitle")}
        </p>

        {/* ¿Qué? Si ya se sabe a cuál conjunto es (vino de un aviso
               puntual, ver conjuntoPreseleccionado), no se vuelve a
               preguntar — antes se preguntaba igual apenas había más de
               un conjunto asignado, aunque ya se supiera la respuesta. */}
        {!conjuntoPreseleccionado && conjuntos.length > 1 && (
          <div className="mb-4">
            <label
              htmlFor="auditoria-conjunto"
              className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
            >
              {t("dashboards.reciclador.auditoria.conjuntoLabel")}
            </label>
            <select
              id="auditoria-conjunto"
              value={idConjunto}
              onChange={(e) => setIdConjunto(e.target.value)}
              className="focus-ring w-full cursor-pointer rounded-lg border border-edge bg-white p-2.5 text-sm text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-gray-100"
            >
              <option value="">{t("auth.register.fields.selectPlaceholder")}</option>
              {conjuntos.map((c) => (
                <option key={c.id_conjunto_residencial} value={c.id_conjunto_residencial}>
                  {c.nombre_conjunto}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mb-4">
          <label className="mb-2 block text-xs font-medium text-gray-600 dark:text-gray-400">
            {t("dashboards.reciclador.auditoria.nivelLabel")}
          </label>
          {/* ¿Qué? Los 3 botones muestran su color desde el inicio (como un
                 semáforo), no solo al elegirlos — antes todos se veían
                 grises hasta tocar uno, y en modo oscuro eso se leía como
                 un error de color en vez de un estado "sin elegir". El
                 elegido se distingue con un anillo, no con ser el único
                 con color. */}
          {/* ¿Qué? role="radiogroup" + role="radio"/aria-checked en cada botón:
                 son 3 opciones mutuamente excluyentes (como los botones de
                 radio de un formulario), pero antes el "elegido" solo se
                 distinguía por una clase CSS — invisible para quien usa un
                 lector de pantalla. */}
          <div
            className="grid grid-cols-3 gap-2"
            role="radiogroup"
            aria-label={t("dashboards.reciclador.auditoria.nivelLabel")}
          >
            {ORDEN_NIVELES_SELECCIONABLES.map((n) => {
              const { icon: Icon, claseBadge, claseSeleccionado } = NIVELES_DESEMPENO[n];
              const seleccionado = nivel === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={seleccionado}
                  onClick={() => setNivel(n)}
                  className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 px-2 py-4 text-sm font-semibold transition-all ${
                    seleccionado
                      ? claseSeleccionado
                      : `border-transparent opacity-70 hover:opacity-100 ${claseBadge}`
                  }`}
                >
                  {/* ¿Qué? Carita grande. Sin elegir se redibuja al pasar el mouse o enfocar (icon-draw);
                            la elegida da un saltito una sola vez (icon-appear + icon-hop).
                      ¿Para qué? Que el toque se sienta respondido, sin una animación larga.
                      ¿Impacto? Las dos animaciones ya respetan "reducir movimiento" (ver index.css). */}
                  <Icon
                    className={`icon-xl ${seleccionado ? "icon-appear icon-hop" : "icon-draw"}`}
                    aria-hidden="true"
                  />
                  {t(`dashboards.reciclador.auditoria.niveles.${n.toLowerCase()}`)}
                </button>
              );
            })}
          </div>
          {/* ¿Qué? Mensaje corto con lo que quedó elegido. Neutro a propósito: no define qué
                    significa cada nivel, eso lo decide el proyecto.
              ¿Para qué? Confirmar la elección con palabras, además de color y carita. */}
          {nivel && (
            <p
              role="status"
              className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${NIVELES_DESEMPENO[nivel].claseBadge}`}
            >
              {t("dashboards.reciclador.auditoria.nivelElegido", {
                nivel: t(`dashboards.reciclador.auditoria.niveles.${nivel.toLowerCase()}`),
              })}
            </p>
          )}
        </div>

        <div className="mb-4">
          <label
            htmlFor="auditoria-tema"
            className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
          >
            {t("dashboards.reciclador.auditoria.temaLabel")}
          </label>
          <select
            id="auditoria-tema"
            value={tema}
            onChange={(e) => {
              setTema(e.target.value);
              setMarcadas([]);
            }}
            className="focus-ring w-full cursor-pointer rounded-lg border border-edge bg-white p-2.5 text-sm text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-gray-100"
          >
            <option value="">{t("dashboards.reciclador.auditoria.temaPlaceholder")}</option>
            {temas.map((cat) => (
              <option key={cat.id_categoria} value={cat.id_categoria}>
                {cat.nombre_corto ?? cat.nombre}
              </option>
            ))}
          </select>
        </div>

        {nivel && nivel !== "BUENA" && leccionesDelTema.length > 0 && (
          <details className="mb-4 rounded-lg border border-edge dark:border-night-edge">
            <summary className="focus-ring cursor-pointer rounded-lg p-2.5 text-sm">
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {t("dashboards.reciclador.auditoria.queFallo.title")}
              </span>{" "}
              <span className="text-gray-500 dark:text-gray-400">
                {marcadas.length
                  ? t("dashboards.reciclador.auditoria.queFallo.marked", {
                      count: marcadas.length,
                    })
                  : t("dashboards.reciclador.auditoria.queFallo.whole")}
              </span>
            </summary>
            <fieldset className="max-h-56 overflow-y-auto border-t border-edge px-2.5 dark:border-night-edge">
              <legend className="sr-only">
                {t("dashboards.reciclador.auditoria.queFallo.title")}
              </legend>
              {leccionesDelTema.map((leccion) => (
                <label
                  key={leccion.id_contenido}
                  className="touch-target-h flex cursor-pointer items-center gap-3 text-sm text-gray-900 dark:text-gray-100"
                >
                  <input
                    type="checkbox"
                    className="focus-ring h-4 w-4 shrink-0 cursor-pointer accent-accent-700"
                    checked={marcadas.includes(leccion.id_contenido)}
                    onChange={(e) =>
                      setMarcadas((antes) =>
                        e.target.checked
                          ? [...antes, leccion.id_contenido]
                          : antes.filter((id) => id !== leccion.id_contenido),
                      )
                    }
                  />
                  {leccion.titulo_tema}
                </label>
              ))}
            </fieldset>
          </details>
        )}

        <div className="mb-4">
          <label
            htmlFor="auditoria-descripcion"
            className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400"
          >
            {t("dashboards.reciclador.auditoria.descripcionLabel")}
          </label>
          <textarea
            id="auditoria-descripcion"
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={AUDITORIA_DESCRIPCION_MAX_LENGTH}
            aria-describedby="auditoria-descripcion-contador"
            rows={2}
            placeholder={t("dashboards.reciclador.auditoria.descripcionPlaceholder")}
            className="focus-ring w-full resize-none rounded-lg border border-edge bg-white p-2.5 text-sm text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-gray-100"
          />
          <ContadorCaracteres
            id="auditoria-descripcion-contador"
            actual={descripcion.length}
            max={AUDITORIA_DESCRIPCION_MAX_LENGTH}
          />
        </div>

        <div className="mb-5">
          <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
            {t("dashboards.reciclador.auditoria.evidenciaLabel")}
          </label>

          {fotos.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {fotos.map((foto, i) => (
                <div
                  key={foto.url}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gray-200 dark:border-night-line"
                >
                  <img
                    src={foto.url}
                    alt={foto.archivo.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => quitarFoto(i)}
                    aria-label={t("dashboards.reciclador.auditoria.evidenciaQuitar")}
                    title={t("dashboards.reciclador.auditoria.evidenciaQuitar")}
                    className="absolute right-1 top-1 cursor-pointer rounded-full bg-black/60 p-0.5 text-white transition-colors hover:bg-black/80"
                  >
                    <X className="icon-sm" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {fotos.length < MAXIMO_FOTOS ? (
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-edge px-4 py-3 text-sm text-gray-600 transition-colors hover:border-accent-400 dark:border-night-edge dark:text-gray-300">
              {fotos.length === 0 ? (
                <Camera className="icon-md shrink-0" />
              ) : (
                <Plus className="icon-md shrink-0" />
              )}
              {fotos.length === 0
                ? t("dashboards.reciclador.auditoria.evidenciaHint")
                : t("dashboards.reciclador.auditoria.evidenciaAgregarOtra")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  // ¿Qué? Se copian los archivos a un arreglo ANTES de vaciar el campo.
                  // ¿Para qué? En Chrome `e.target.files` es una lista "viva": al hacer
                  //           `value = ""` queda vacía. React ejecuta la función de
                  //           `setEvidencias` más tarde, y para entonces ya no había
                  //           archivos: la foto nunca se adjuntaba y el botón se quedaba
                  //           en "Completa el formulario" (error hallado en #459).
                  // ¿Impacto? Sin la copia, el Reciclador no podía enviar ninguna auditoría.
                  const archivos = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  agregarFotos(archivos);
                }}
              />
            </label>
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {t("dashboards.reciclador.auditoria.evidenciaMaximoAlcanzado")}
            </p>
          )}
        </div>

        {error && (
          <div className="mb-4">
            <Alert type="error" message={error} onClose={() => setError(null)} />
          </div>
        )}

        {/* ¿Qué? Barra de progreso de la subida de las fotos.
            ¿Para qué? Issue #458: el porcentaje ya salía solo como texto dentro del
                      botón; la barra muestra de un vistazo cuánto falta, sobre todo
                      con 3 fotos de varios MB y mala conexión.
            ¿Impacto? Solo se ve mientras se envía. */}
        {enviando && (
          <div className="mb-4">
            <ProgressBar
              value={progreso}
              label={t("dashboards.reciclador.auditoria.uploadingPhotos")}
            />
          </div>
        )}

        <div className="flex gap-2">
          <Button variant="secondary" fullWidth type="button" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="primary"
            fullWidth
            type="button"
            onClick={intentarEnviar}
            disabled={enviando || formularioIncompleto}
          >
            {enviando && <Spinner size="sm" tone="current" />}
            {enviando
              ? // ¿Qué? Antes solo decía "Enviando..." sin ningún número.
                // ¿Para qué? Una subida que de verdad avanza (pero lento, por
                //           una mala conexión) se veía IGUAL que una que ya
                //           se había colgado — nada distinguía "está
                //           funcionando" de "no va a terminar nunca".
                // ¿Impacto? Con el porcentaje real (onUploadProgress de
                //           axios), el reciclador ve que sí está avanzando.
                t("dashboards.reciclador.auditoria.sendingProgress", { porcentaje: progreso })
              : formularioIncompleto
                ? t("dashboards.reciclador.auditoria.submitIncomplete")
                : t("dashboards.reciclador.auditoria.submit")}
          </Button>
        </div>
      </div>

      {confirmando && nivel && (
        // ¿Qué? La confirmación dice A CUÁL conjunto se envía y separa, en una línea ámbar aparte, que la
        //       auditoría ya no se puede editar.
        // ¿Para qué? Con varios conjuntos, el Reciclador podía confirmar sin saber a cuál iba; y la
        //           advertencia más importante estaba perdida al final de un párrafo.
        // ¿Impacto? "warning" (ámbar) porque la acción no se puede deshacer.
        <ConfirmModal
          layer="stacked"
          icon={ClipboardCheck}
          variant="warning"
          ariaLabel={t("dashboards.reciclador.auditoria.confirmSubmit.ariaLabel")}
          title={t("dashboards.reciclador.auditoria.confirmSubmit.title")}
          description={t("dashboards.reciclador.auditoria.confirmSubmit.description", {
            tema: nombreTema(tema),
            nivel: t(`dashboards.reciclador.auditoria.niveles.${nivel.toLowerCase()}`),
            conjunto:
              conjuntos.find((c) => c.id_conjunto_residencial === idConjunto)?.nombre_conjunto ??
              "",
          })}
          confirmLabel={t("dashboards.reciclador.auditoria.confirmSubmit.confirm")}
          onConfirm={enviar}
          onClose={() => setConfirmando(false)}
        >
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:bg-amber-400/10 dark:text-amber-200">
            {t("dashboards.reciclador.auditoria.confirmSubmit.irreversible")}
          </p>
        </ConfirmModal>
      )}
    </Modal>
  );
}
