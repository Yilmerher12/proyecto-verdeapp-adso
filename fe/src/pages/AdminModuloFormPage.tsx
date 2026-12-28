/**
 * Archivo: pages/AdminModuloFormPage.tsx
 * ¿Qué? Crear o editar un módulo educativo en su propia página, con la vista del Residente al lado.
 * ¿Para qué? Issue #960: el formulario creció (tarjetas, resumen, palabras clave y quiz) y ya no cabe en una ventana.
 * ¿Impacto? Reemplaza la ventana de «Contenido educativo»; salir con cambios sin guardar pide confirmación.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useBlocker, useNavigate, useParams } from "react-router-dom";
import { BookOpen, Undo2 } from "lucide-react";

import { motivoDelServidor } from "@/api/axios";
import { CLASE_AREA, EditorTarjetas } from "@/components/educativo/EditorTarjetas";
import { EditorPreguntas } from "@/components/educativo/EditorPreguntas";
import { VistaPreviaLeccion } from "@/components/educativo/VistaPreviaLeccion";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { GuiaApoyoField } from "@/components/ui/GuiaApoyoField";
import { InputField } from "@/components/ui/InputField";
import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { listarCategorias, type Categoria } from "@/lib/categoriasApi";
import {
  crearContenido,
  editarContenido,
  listarPreguntas,
  obtenerContenido,
} from "@/lib/contenidoEducativoApi";
import {
  MAX_PREGUNTAS,
  MAX_PUNTOS,
  separarCuerpo,
  tarjetaVacia,
  unirCuerpo,
  type Tarjeta,
} from "@/lib/leccionFormulario";
import {
  preguntaCompleta,
  preguntaEmpezada,
  preguntaVacia,
  type Pregunta,
} from "@/lib/preguntasQuiz";
import {
  CONTENIDO_CUERPO_MAX_LENGTH,
  CONTENIDO_TITULO_MAX_LENGTH,
  ENLACE_MAX_LENGTH,
  REGEX_VIDEO_YOUTUBE,
} from "@/lib/validacion";

const LISTA = "/admin/contenido-educativo";

interface Campos {
  id_categoria: string;
  titulo_tema: string;
  url_video: string;
  resumen: string;
  introduccion: string;
  tarjetas: Tarjeta[];
  url_guia: string;
  fuente: string;
  palabras: string;
  preguntas: Pregunta[];
}

const camposVacios = (): Campos => ({
  id_categoria: "",
  titulo_tema: "",
  url_video: "",
  resumen: "",
  introduccion: "",
  tarjetas: [tarjetaVacia()],
  url_guia: "",
  fuente: "",
  palabras: "",
  preguntas: Array.from({ length: MAX_PREGUNTAS }, preguntaVacia),
});

const puntos = (texto: string) =>
  texto
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

function Seccion({
  titulo,
  ayuda,
  children,
}: {
  titulo: string;
  ayuda?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white">{titulo}</h2>
      {ayuda && <p className="text-xs text-gray-500 dark:text-gray-400">{ayuda}</p>}
      {children}
    </section>
  );
}

export function AdminModuloFormPage() {
  const { t } = useTranslation();
  const p = "adminModulo";
  const { id } = useParams();
  const navigate = useNavigate();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [campos, setCampos] = useState<Campos>(camposVacios);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [cambiado, setCambiado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [revisado, setRevisado] = useState(false);
  const guardado = useRef(false);

  // ¿Qué? Frena cualquier salida de la página con cambios: el enlace de arriba, el menú lateral y la flecha del navegador.
  const bloqueo = useBlocker(
    ({ currentLocation, nextLocation }) =>
      cambiado && !guardado.current && currentLocation.pathname !== nextLocation.pathname,
  );

  // ¿Qué? Recargar o cerrar la pestaña no pasa por el enrutador: ahí avisa el propio navegador.
  useEffect(() => {
    if (!cambiado) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [cambiado]);

  useEffect(() => {
    const modulo = id
      ? Promise.all([obtenerContenido(id), listarPreguntas(id)])
      : Promise.resolve(null);
    Promise.all([listarCategorias(), modulo])
      .then(([cats, datos]) => {
        setCategorias(cats);
        if (!datos) return;
        const [m, preguntas] = datos;
        const { introduccion, tarjetas, fuente } = separarCuerpo(m.cuerpo_texto);
        setCampos({
          id_categoria: m.id_categoria,
          titulo_tema: m.titulo_tema,
          url_video: m.url_video ?? "",
          resumen: m.resumen.join("\n"),
          introduccion,
          tarjetas,
          url_guia: m.url_guia ?? "",
          fuente,
          palabras: m.palabras_clave.join(", "),
          preguntas: Array.from(
            { length: MAX_PREGUNTAS },
            (_, i) => preguntas[i] ?? preguntaVacia(),
          ),
        });
      })
      .catch(() => setErrorCarga(true))
      .finally(() => setCargando(false));
  }, [id]);

  const cambiar = <K extends keyof Campos>(campo: K, valor: Campos[K]) => {
    setCampos((previos) => ({ ...previos, [campo]: valor }));
    setErrores((previos) => ({ ...previos, [campo]: "" }));
    setCambiado(true);
  };

  const cuerpo = unirCuerpo(campos.introduccion, campos.tarjetas, campos.fuente);
  const validar: Record<string, () => string> = {
    id_categoria: () => (campos.id_categoria ? "" : t(`${p}.validation.category`)),
    titulo_tema: () => (campos.titulo_tema.trim().length >= 5 ? "" : t(`${p}.validation.title`)),
    url_video: () =>
      !campos.url_video.trim() || REGEX_VIDEO_YOUTUBE.test(campos.url_video.trim())
        ? ""
        : t(`${p}.validation.video`),
    url_guia: () => {
      const v = campos.url_guia.trim();
      return !v || /^https:\/\/[^/\s]+/.test(v) || v.startsWith("/uploads/")
        ? ""
        : t(`${p}.validation.guide`);
    },
    resumen: () =>
      puntos(campos.resumen).length <= MAX_PUNTOS &&
      puntos(campos.resumen).every((x) => x.length <= 200)
        ? ""
        : t(`${p}.validation.summary`, { max: MAX_PUNTOS }),
    tarjetas: () => {
      if (!campos.tarjetas.some((x) => x.texto.trim())) return t(`${p}.validation.cards`);
      if (cuerpo.length > CONTENIDO_CUERPO_MAX_LENGTH) return t(`${p}.validation.tooLong`);
      return cuerpo.length < 20 ? t(`${p}.validation.tooShort`) : "";
    },
  };
  const alSalir = (campo: string) => () =>
    setErrores((previos) => ({ ...previos, [campo]: validar[campo]() }));

  const guardar = async () => {
    const nuevos = Object.fromEntries(Object.entries(validar).map(([campo, f]) => [campo, f()]));
    setErrores(nuevos);
    setRevisado(true);
    const aMedias = campos.preguntas.some((x) => preguntaEmpezada(x) && !preguntaCompleta(x));
    if (Object.values(nuevos).some(Boolean) || aMedias) {
      setErrorGuardar(t(`${p}.validation.review`));
      return;
    }
    setGuardando(true);
    setErrorGuardar(null);
    const payload = {
      id_categoria: campos.id_categoria,
      titulo_tema: campos.titulo_tema,
      cuerpo_texto: cuerpo,
      url_video: campos.url_video.trim() || null,
      url_guia: campos.url_guia.trim() || null,
      resumen: puntos(campos.resumen),
      palabras_clave: campos.palabras.split(",").filter((x) => x.trim().length >= 3),
      preguntas: campos.preguntas.filter(preguntaCompleta),
    };
    try {
      await (id ? editarContenido(id, payload) : crearContenido(payload));
      guardado.current = true;
      navigate(LISTA);
    } catch (err) {
      setErrorGuardar(motivoDelServidor(err) ?? t("common.saveError"));
      setGuardando(false);
    }
  };

  const temas = [...new Set(campos.tarjetas.map((x) => x.titulo.trim()).filter(Boolean))];
  const mensajeDe = (campo: string) =>
    errores[campo] ? (
      <p className="text-sm text-red-600 dark:text-red-300" role="alert">
        {errores[campo]}
      </p>
    ) : null;

  return (
    <div className={`${ANCHO_PAGINA.normal} space-y-6 pt-6`}>
      <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-100 dark:bg-accent-300/10">
          <BookOpen className="icon-xl text-accent-700 dark:text-accent-400" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t(id ? `${p}.editTitle` : `${p}.newTitle`)}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{t(`${p}.section`)}</p>
        </div>
      </div>

      {cargando ? (
        <Esqueleto mensaje={t("common.loading")} variante="filas" />
      ) : errorCarga ? (
        <Alert type="error" message={t(`${p}.loadError`)} />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="space-y-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card">
            <Seccion titulo={t(`${p}.sections.basics`)}>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {t(`${p}.fields.category`)}
                <select
                  value={campos.id_categoria}
                  onChange={(e) => cambiar("id_categoria", e.target.value)}
                  onBlur={alSalir("id_categoria")}
                  aria-invalid={!!errores.id_categoria}
                  className="focus-ring mt-1.5 w-full cursor-pointer rounded-lg border border-edge bg-gray-50 px-4 py-2.5 text-sm text-gray-900 dark:border-night-edge dark:bg-night-field dark:text-white"
                >
                  <option value="">{t(`${p}.fields.categoryChoose`)}</option>
                  {categorias.map((c) => (
                    <option key={c.id_categoria} value={c.id_categoria}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </label>
              {mensajeDe("id_categoria")}
              <InputField
                label={t(`${p}.fields.title`)}
                name="titulo_tema"
                value={campos.titulo_tema}
                maxLength={CONTENIDO_TITULO_MAX_LENGTH}
                onChange={(e) => cambiar("titulo_tema", e.target.value)}
                onBlur={alSalir("titulo_tema")}
                error={errores.titulo_tema}
              />
            </Seccion>

            <Seccion titulo={t(`${p}.sections.video`)}>
              <InputField
                label={t(`${p}.fields.video`)}
                name="url_video"
                value={campos.url_video}
                maxLength={ENLACE_MAX_LENGTH}
                placeholder="https://www.youtube.com/watch?v=..."
                onChange={(e) => cambiar("url_video", e.target.value)}
                onBlur={alSalir("url_video")}
                error={errores.url_video}
              />
            </Seccion>

            <Seccion
              titulo={t(`${p}.sections.summary`)}
              ayuda={t(`${p}.help.summary`, { max: MAX_PUNTOS })}
            >
              <textarea
                rows={4}
                value={campos.resumen}
                onChange={(e) => cambiar("resumen", e.target.value)}
                onBlur={alSalir("resumen")}
                aria-label={t(`${p}.sections.summary`)}
                aria-invalid={!!errores.resumen}
                className={CLASE_AREA}
              />
              {mensajeDe("resumen")}
            </Seccion>

            <Seccion titulo={t(`${p}.sections.explanation`)}>
              <textarea
                rows={3}
                value={campos.introduccion}
                onChange={(e) => cambiar("introduccion", e.target.value)}
                aria-label={t(`${p}.fields.intro`)}
                placeholder={t(`${p}.fields.intro`)}
                className={CLASE_AREA}
              />
              <EditorTarjetas tarjetas={campos.tarjetas} onChange={(x) => cambiar("tarjetas", x)} />
              {mensajeDe("tarjetas")}
            </Seccion>

            <Seccion titulo={t(`${p}.sections.source`)}>
              <textarea
                rows={2}
                value={campos.fuente}
                onChange={(e) => cambiar("fuente", e.target.value)}
                aria-label={t(`${p}.fields.sourceText`)}
                placeholder={t(`${p}.fields.sourceText`)}
                className={CLASE_AREA}
              />
              <GuiaApoyoField
                label={t(`${p}.fields.sourceFile`)}
                value={campos.url_guia}
                onChange={(url) => cambiar("url_guia", url)}
                errorEnlace={errores.url_guia}
                onBlurEnlace={alSalir("url_guia")}
              />
            </Seccion>

            <Seccion titulo={t(`${p}.sections.keywords`)} ayuda={t(`${p}.help.keywords`)}>
              <InputField
                label={t(`${p}.sections.keywords`)}
                name="palabras"
                value={campos.palabras}
                placeholder="atún, lata, sardina"
                onChange={(e) => cambiar("palabras", e.target.value)}
              />
            </Seccion>

            <Seccion titulo={t(`${p}.sections.quiz`)}>
              <EditorPreguntas
                preguntas={campos.preguntas}
                temas={temas}
                revisar={revisado}
                onChange={(x) => cambiar("preguntas", x)}
              />
            </Seccion>
          </div>

          {/* ¿Qué? En pantalla ancha, vista previa y botones quedan quietos a la derecha; en angosta ("contents") los botones son el pie. */}
          <div className="contents xl:sticky xl:top-4 xl:flex xl:flex-col xl:gap-3 xl:self-start">
            <aside className="rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-night-line dark:bg-night-panel xl:max-h-[calc(100dvh-20rem)] xl:overflow-y-auto">
              <VistaPreviaLeccion
                preguntas={campos.preguntas}
                modulo={{
                  modulo_categoria:
                    categorias.find((c) => c.id_categoria === campos.id_categoria)?.nombre ?? "",
                  titulo_tema: campos.titulo_tema || t(`${p}.preview.titlePlaceholder`),
                  cuerpo_texto: cuerpo,
                  resumen: puntos(campos.resumen).slice(0, MAX_PUNTOS),
                  url_video: campos.url_video.trim(),
                  url_guia: campos.url_guia,
                }}
              />
            </aside>
            <div className="sticky bottom-0 z-30 space-y-3 border-t border-gray-200 bg-white p-3 dark:border-night-line dark:bg-night-card xl:static xl:rounded-2xl xl:border xl:border-gray-100">
              {errorGuardar && (
                <Alert type="error" message={errorGuardar} onClose={() => setErrorGuardar(null)} />
              )}
              <div className="flex flex-wrap items-center justify-end gap-2">
                {cambiado && (
                  <span className="mr-auto text-xs text-gray-500 dark:text-gray-400">
                    {t(`${p}.unsaved`)}
                  </span>
                )}
                <Button variant="secondary" type="button" onClick={() => navigate(LISTA)}>
                  {t("common.cancel")}
                </Button>
                <Button variant="primary" type="button" onClick={guardar} disabled={guardando}>
                  {guardando ? t("common.saving") : t("common.save")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {bloqueo.state === "blocked" && (
        <ConfirmModal
          icon={Undo2}
          variant="danger"
          ariaLabel={t(`${p}.leave.title`)}
          title={t(`${p}.leave.title`)}
          description={t(`${p}.leave.warning`)}
          confirmLabel={t(`${p}.leave.confirm`)}
          onConfirm={() => bloqueo.proceed()}
          onClose={() => bloqueo.reset()}
        />
      )}
    </div>
  );
}
