import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import axios from "axios";
import {
  TriangleAlert,
  Archive,
  CalendarClock,
  ChevronDown,
  Clock,
  Newspaper,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Video,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE_URL } from "@/api/axios";
import { enlaceAdjuntoSeguro } from "@/lib/enlaceSeguro";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ContenidoRecargable } from "@/components/ui/ContenidoRecargable";
import { GuiaApoyoField } from "@/components/ui/GuiaApoyoField";
import type { ConjuntoOption } from "@/components/ui/ConjuntoCombobox";
import { ConjuntoComboboxMultiple } from "@/components/ui/ConjuntoComboboxMultiple";
import { Alert } from "@/components/ui/Alert";
import { Paginacion } from "@/components/ui/Paginacion";
import { ContadorCaracteres } from "@/components/ui/ContadorCaracteres";
import { FechaEnPalabras } from "@/components/ui/FechaEnPalabras";
import {
  DIAS_MAX_EXPIRACION,
  ENLACE_MAX_LENGTH,
  NOVEDAD_TEXTO_MAX_LENGTH,
  REGEX_VIDEO_YOUTUBE,
  rangoFechaAviso,
  validarFechaAviso,
} from "@/lib/validacion";
import { usePaginacion } from "@/hooks/usePaginacion";
import { TextoRecortable } from "@/components/ui/TextoRecortable";
import { formatearFechaUTC, formatearFechaCreacion, isoToDateInputUTC } from "@/lib/dateFormat";
import { Button } from "@/components/ui/Button";
import {
  archivarNovedad,
  crearNovedad,
  editarNovedad,
  listarTodasLasNovedades,
  type AlcanceNovedad,
  type Novedad,
} from "@/lib/novedadesApi";

// ¿Qué? Cuántas novedades se piden por página (issue #227).
const TAMANO_PAGINA = 8;

// ¿Qué? Una novedad que vence en 7 días o menos se marca "Expira en N días"
//       — el sistema la archiva sola al vencer (RN-004), así que avisar
//       antes le da tiempo al Admin de editarla o de publicar una nueva.
const DIAS_EXPIRA_PRONTO = 7;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

interface FormState {
  alcance: AlcanceNovedad;
  texto: string;
  url_adjunto: string;
  url_video: string;
  fecha_expiracion: string;
  // ¿Qué? "elegir" = solo a los `conjuntos` marcados (uno o varios);
  //       "todos" = a todos los conjuntos del alcance. Arranca en "elegir"
  //       y sin ninguno marcado: publicar a todos tiene que ser una
  //       decisión, no algo que pase por descuido.
  modoConjunto: "elegir" | "todos";
  conjuntos: ConjuntoOption[];
}

const FORM_VACIO: FormState = {
  alcance: "TODOS",
  texto: "",
  url_adjunto: "",
  url_video: "",
  fecha_expiracion: "",
  modoConjunto: "elegir",
  conjuntos: [],
};

const ALCANCES: AlcanceNovedad[] = ["TODOS", "RESIDENTES", "RECICLADORES", "ADMIN_CONJUNTO"];

// ¿Qué? Issue #7 (hallazgo F2 de la auditoría) — una novedad no tiene
//       título, solo texto libre; se usa un recorte corto como el nombre
//       que distingue cada fila en los aria-label de editar/archivar.
function resumirTexto(texto: string): string {
  return texto.length > 40 ? `${texto.slice(0, 40)}…` : texto;
}

// ¿Qué? Días que le quedan a una novedad activa, redondeando hacia arriba;
//       null si ya está archivada o le falta más de DIAS_EXPIRA_PRONTO.
function diasParaExpirar(item: Novedad): number | null {
  if (item.archivada) return null;
  const dias = Math.ceil((new Date(item.fecha_expiracion).getTime() - Date.now()) / MS_POR_DIA);
  return dias >= 1 && dias <= DIAS_EXPIRA_PRONTO ? dias : null;
}

// ¿Qué? Mismo buscador de conjuntos que ya usa el panel principal del Admin
//       (nunca un <select> con miles de opciones: se pide solo lo escrito).
const fetchConjuntos = (query: string): Promise<ConjuntoOption[]> =>
  axios
    .get(`${API_BASE_URL}/api/v1/geography/conjuntos/todos`, {
      params: { search: query || undefined, limit: 20 },
    })
    .then((res) => res.data);

/**
 * ¿Qué? Panel del Administrador del Sistema para publicar, editar y
 *       archivar novedades generales de la plataforma (RQF-015,
 *       HU-032/034/035).
 * ¿Para qué? A diferencia de Comunicados (por conjunto), el alcance base es
 *           un rol de TODA la plataforma — un conjunto puntual es opcional
 *           y vive dentro de "Más opciones".
 */
export function AdminNovedadesPage() {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [novedades, setNovedades] = useState<Novedad[]>([]);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // ¿Qué? Cambia cada vez que hay que volver a pedir la lista (después de
  //       guardar o archivar) sin depender de que cambie un filtro.
  const [version, setVersion] = useState(0);

  // ---------- Filtros ----------
  const [alcanceFiltro, setAlcanceFiltro] = useState<"" | AlcanceNovedad>("");
  const [verArchivadas, setVerArchivadas] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  // ¿Qué? Lo que realmente se manda al backend — se actualiza 350 ms después
  //       de dejar de escribir, para no pedir la lista con cada tecla.
  const [busquedaAplicada, setBusquedaAplicada] = useState("");

  const [creando, setCreando] = useState(false);
  const [editando, setEditando] = useState<Novedad | null>(null);
  const [form, setForm] = useState<FormState>(FORM_VACIO);
  const [masOpciones, setMasOpciones] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorVideo, setErrorVideo] = useState("");
  const [errorFechaExpiracion, setErrorFechaExpiracion] = useState("");
  // ¿Qué? Issue #9 (hallazgo U2 de la auditoría) — archivar se ejecutaba
  //       directo al clic, sin confirmar, a diferencia de eliminar un
  //       comunicado (misma acción conceptual, otra pantalla).
  const [aArchivar, setAArchivar] = useState<Novedad | null>(null);
  // ¿Qué? true mientras corre la acción de la confirmación (issue #458).
  // ¿Para qué? Antes no pasaba nada visible mientras tardaba y se podía confirmar dos veces.
  const [archivando, setArchivando] = useState(false);

  const paginacion = usePaginacion(TAMANO_PAGINA, total);
  const { reiniciar, offset } = paginacion;

  useEffect(() => {
    const id = setTimeout(() => {
      setBusquedaAplicada(busqueda);
      reiniciar();
    }, 350);
    return () => clearTimeout(id);
  }, [busqueda, reiniciar]);

  useEffect(() => {
    if (!user) return;
    setCargando(true);
    listarTodasLasNovedades(TAMANO_PAGINA, offset, {
      alcance: alcanceFiltro || undefined,
      incluirArchivadas: verArchivadas,
      search: busquedaAplicada,
    })
      .then(({ items, total: totalRes }) => {
        setNovedades(items);
        setTotal(totalRes);
      })
      .catch((err) => console.error("Error cargando novedades", err))
      .finally(() => setCargando(false));
  }, [user, offset, alcanceFiltro, verArchivadas, busquedaAplicada, version]);

  const cambiarAlcanceFiltro = (valor: "" | AlcanceNovedad) => {
    setAlcanceFiltro(valor);
    reiniciar();
  };

  const cambiarVerArchivadas = () => {
    setVerArchivadas((v) => !v);
    reiniciar();
  };

  const abrirCrear = () => {
    setForm(FORM_VACIO);
    setMasOpciones(false);
    setErrorVideo("");
    setCreando(true);
  };

  const abrirEditar = (item: Novedad) => {
    setForm({
      alcance: item.alcance,
      texto: item.texto,
      url_adjunto: item.url_adjunto ?? "",
      url_video: item.url_video ?? "",
      fecha_expiracion: isoToDateInputUTC(item.fecha_expiracion),
      modoConjunto: "elegir",
      conjuntos: [],
    });
    // ¿Qué? Si ya trae adjunto o video, "Más opciones" se abre sola para
    //       que se vea lo que ya tiene puesto.
    setMasOpciones(Boolean(item.url_adjunto || item.url_video));
    setErrorVideo("");
    setEditando(item);
  };

  const cerrarFormulario = () => {
    setCreando(false);
    setEditando(null);
    setErrorMsg(null);
    setErrorFechaExpiracion("");
  };

  // ¿Qué? Misma condición que ya revisaba "guardar" al hacer clic, pero
  //       calculada ANTES, para deshabilitar el botón en vez de dejar que
  //       el Admin del Sistema se entere después de intentar enviar.
  //       No haber elegido ningún conjunto (ni marcado "Todos") también
  //       cuenta como incompleto — solo al crear: al editar, los conjuntos
  //       ya no cambian.
  const formularioIncompleto =
    !form.texto.trim() ||
    (!editando && form.modoConjunto === "elegir" && form.conjuntos.length === 0);

  // ¿Qué? Issue #357: misma regla que be/app/utils/enlaces.py — el video
  //       solo puede ser de YouTube por https://.
  // ¿Para qué? Sin esto, el backend respondía 422 y el Admin veía un aviso
  //           genérico en vez del error pegado al campo del video.
  const validarVideo = (): string => {
    const valor = form.url_video.trim();
    const mensaje =
      valor && !REGEX_VIDEO_YOUTUBE.test(valor)
        ? t("novedades.admin.validation.videoNotYoutube")
        : "";
    setErrorVideo(mensaje);
    return mensaje;
  };

  // ¿Qué? Issue #367 — misma regla que be/app/utils/fechas.py: desde hoy
  //       hasta un año. Una novedad vencida al editarla trae su fecha pasada
  //       precargada, y aquí se pide una nueva antes de guardar.
  const validarFechaExpiracion = (): string => {
    const motivo = validarFechaAviso(form.fecha_expiracion);
    const mensaje = motivo ? t(`common.${motivo}`, { dias: DIAS_MAX_EXPIRACION }) : "";
    setErrorFechaExpiracion(mensaje);
    return mensaje;
  };
  const rangoFecha = rangoFechaAviso();

  const guardar = async () => {
    if (!user) return;
    if (validarFechaExpiracion()) return;
    if (validarVideo()) {
      // ¿Qué? El campo vive dentro de "Más opciones": se abre para que el
      //       Admin vea el error aunque la sección estuviera recogida.
      setMasOpciones(true);
      return;
    }
    if (!form.texto.trim()) {
      setErrorMsg(t("novedades.admin.validation.textoRequerido"));
      return;
    }
    if (!editando && form.modoConjunto === "elegir" && form.conjuntos.length === 0) {
      setErrorMsg(t("novedades.admin.validation.conjuntoRequerido"));
      return;
    }

    setGuardando(true);
    setErrorMsg(null);
    const fechaExpiracion = form.fecha_expiracion ? `${form.fecha_expiracion}T23:59:59` : null;

    try {
      if (editando) {
        await editarNovedad(editando.id_novedad, {
          texto: form.texto.trim(),
          url_adjunto: form.url_adjunto.trim() || null,
          url_video: form.url_video.trim() || null,
          fecha_expiracion: fechaExpiracion,
        });
      } else {
        await crearNovedad({
          alcance: form.alcance,
          texto: form.texto.trim(),
          url_adjunto: form.url_adjunto.trim() || null,
          url_video: form.url_video.trim() || null,
          conjuntos:
            form.modoConjunto === "elegir"
              ? form.conjuntos.map((c) => c.id_conjunto_residencial)
              : [],
          fecha_expiracion: fechaExpiracion,
        });
      }
      cerrarFormulario();
      setVersion((v) => v + 1);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setErrorMsg(err.message || t("common.saveError"));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarArchivar = async () => {
    if (!user || !aArchivar) return;
    setArchivando(true);
    try {
      await archivarNovedad(aArchivar.id_novedad);
      setAArchivar(null);
      setVersion((v) => v + 1);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setErrorMsg(err.message || t("novedades.admin.archiveError"));
    } finally {
      setArchivando(false);
    }
  };

  const hayFiltros = alcanceFiltro !== "" || busquedaAplicada.trim() !== "";

  // ¿Qué? Sin conjuntos = "todos"; con uno, su nombre; con varios, la cuenta.
  const etiquetaDestino = (item: Novedad) =>
    item.conjuntos.length === 0
      ? t("novedades.admin.destino.allConjuntos")
      : item.conjuntos.length === 1
        ? item.conjuntos[0].nombre_conjunto
        : t("novedades.admin.destino.several", { count: item.conjuntos.length });

  return (
    <div className={`${ANCHO_PAGINA.normal} space-y-6 pt-6`}>
      <div className="flex items-center justify-between gap-3 bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line p-6 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-50 text-accent-600 dark:bg-accent-300/10 dark:text-accent-500">
            <Newspaper className="icon-lg" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t("novedades.admin.title")}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {t("novedades.admin.subtitle")}
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={abrirCrear}>
          <Plus className="icon-md" />
          {t("novedades.admin.newButton")}
        </Button>
      </div>

      {errorMsg && !creando && !editando && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg(null)} />
      )}

      {/* Issue #596: la lista ya no se recoge (el "Recoger/Desplegar" no aportaba nada), solo lleva su título. */}
      <div className="bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line shadow-sm overflow-hidden">
        <h2 className="px-5 py-4 text-lg font-bold text-gray-900 dark:text-white">
          {t("novedades.admin.listBar")}
        </h2>

        <div
          id="novedades-lista-cuerpo"
          className="space-y-4 border-t border-gray-100 p-5 dark:border-night-line"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {/* ¿Qué? "Todas" ya es "sin filtro"; un chip "Todos" (alcance TODOS)
                    al lado se leía como lo mismo — por eso el alcance TODOS no
                    es un chip de filtro. */}
              {(["", ...ALCANCES.filter((a) => a !== "TODOS")] as const).map((a) => (
                <button
                  key={a || "todas"}
                  type="button"
                  onClick={() => cambiarAlcanceFiltro(a)}
                  aria-pressed={alcanceFiltro === a}
                  className={`touch-target-h cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    alcanceFiltro === a
                      ? "border-accent-600 bg-accent-50 text-accent-700 dark:bg-accent-300/10 dark:text-accent-400"
                      : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 dark:border-night-line dark:bg-night-panel dark:text-gray-400"
                  }`}
                >
                  {a === "" ? t("novedades.admin.filters.all") : t(`novedades.alcances.${a}`)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span
                id="novedades-ver-archivadas"
                className="text-xs font-semibold text-gray-500 dark:text-gray-400"
              >
                {t("novedades.admin.filters.showArchived")}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={verArchivadas}
                aria-labelledby="novedades-ver-archivadas"
                onClick={cambiarVerArchivadas}
                className={`touch-area relative inline-flex h-5 w-9 cursor-pointer items-center rounded-full transition-colors ${
                  verArchivadas ? "bg-accent-600" : "bg-gray-300 dark:bg-night-hover"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                    verArchivadas ? "translate-x-[1.125rem]" : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="icon-sm absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder={t("novedades.admin.filters.searchPlaceholder")}
              aria-label={t("novedades.admin.filters.searchPlaceholder")}
              maxLength={100}
              className="focus-ring touch-target-h w-full rounded-lg border border-edge bg-white py-2 pl-8 pr-3 text-xs text-gray-700 dark:border-night-edge dark:bg-night-panel dark:text-gray-200"
            />
          </div>

          {/* ¿Qué? Issue #615: antes el aviso "Cargando…" salía ARRIBA de las novedades viejas (las dos cosas
                      a la vez). Ahora la lista se atenúa con una barra de progreso al recargar y solo la
                      primera carga muestra el "Cargando…" completo. */}
          <ContenidoRecargable cargando={cargando} mensaje={t("common.loading")} cantidad={8}>
            {novedades.length === 0 && (
              <EmptyState
                icon={Newspaper}
                message={
                  hayFiltros
                    ? t("novedades.admin.filters.noResults")
                    : t("novedades.admin.emptyState")
                }
              />
            )}

            <div className="space-y-3">
              {novedades.map((item) => {
                const dias = diasParaExpirar(item);
                return (
                  <div
                    key={item.id_novedad}
                    className={`rounded-2xl border bg-white p-4 dark:bg-night-panel ${
                      item.archivada
                        ? "border-gray-100 opacity-60 dark:border-night-line"
                        : "border-gray-100 dark:border-night-line"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-400/15 dark:text-purple-300">
                            {t(`novedades.alcances.${item.alcance}`)}
                          </span>
                          <span
                            title={
                              item.conjuntos.map((c) => c.nombre_conjunto).join(", ") || undefined
                            }
                            className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300"
                          >
                            {etiquetaDestino(item)}
                          </span>
                          {dias !== null && (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-400/10 dark:text-amber-200">
                              {t("novedades.admin.expiraPronto", { count: dias })}
                            </span>
                          )}
                          {item.archivada && (
                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600 dark:bg-night-field dark:text-gray-300">
                              {t("novedades.archivedBadge")}
                            </span>
                          )}
                          {item.editado && (
                            <span className="text-xs italic text-gray-500 dark:text-gray-400">
                              {t("comunicados.editedBadge")}
                            </span>
                          )}
                        </div>
                        <TextoRecortable
                          texto={item.texto}
                          className="mt-2 text-sm text-gray-800 dark:text-gray-200 whitespace-pre-line"
                        />
                        {item.conjuntos.length > 1 && (
                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {item.conjuntos.map((c) => c.nombre_conjunto).join(" · ")}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                          {enlaceAdjuntoSeguro(item.url_adjunto) && (
                            <a
                              href={enlaceAdjuntoSeguro(item.url_adjunto) ?? undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-text inline-flex items-center gap-1.5 text-xs"
                            >
                              <Paperclip className="icon-sm" />
                              {t("comunicados.viewAttachment")}
                            </a>
                          )}
                          {enlaceAdjuntoSeguro(item.url_video) && (
                            <a
                              href={enlaceAdjuntoSeguro(item.url_video) ?? undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="link-text inline-flex items-center gap-1.5 text-xs"
                            >
                              <Video className="icon-sm" />
                              {t("novedades.admin.viewVideo")}
                            </a>
                          )}
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-gray-100 pt-2 text-xs text-gray-500 dark:border-night-line dark:text-gray-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="icon-sm" />
                            {t("novedades.admin.creadoEl", {
                              fecha: formatearFechaCreacion(item.created_at),
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="icon-sm" />
                            {t("novedades.admin.expiraEl", {
                              fecha: formatearFechaUTC(item.fecha_expiracion),
                            })}
                          </span>
                        </div>
                      </div>
                      {!item.archivada && (
                        <div className="flex shrink-0 gap-2">
                          <button
                            onClick={() => abrirEditar(item)}
                            className="touch-target flex cursor-pointer items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-600 transition-colors hover:bg-gray-50 dark:border-night-line dark:text-gray-300 dark:hover:bg-night-hover"
                            aria-label={t("novedades.admin.editAria", {
                              resumen: resumirTexto(item.texto),
                            })}
                            title={t("novedades.admin.editAria", {
                              resumen: resumirTexto(item.texto),
                            })}
                          >
                            <Pencil className="icon-md" />
                          </button>
                          <button
                            onClick={() => setAArchivar(item)}
                            className="touch-target flex cursor-pointer items-center justify-center rounded-lg border border-gray-200 p-2 text-amber-600 transition-colors hover:bg-amber-50 dark:border-night-line dark:hover:bg-amber-400/15"
                            aria-label={t("novedades.admin.archiveAria", {
                              resumen: resumirTexto(item.texto),
                            })}
                            title={t("novedades.admin.archiveAria", {
                              resumen: resumirTexto(item.texto),
                            })}
                          >
                            <Archive className="icon-md" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ContenidoRecargable>
        </div>

        {total > 0 && (
          <div className="border-t border-gray-100 dark:border-night-line">
            <Paginacion
              desde={paginacion.desde}
              hasta={paginacion.hasta}
              total={total}
              pagina={paginacion.pagina}
              totalPaginas={paginacion.totalPaginas}
              puedeAnterior={paginacion.puedeAnterior && !cargando}
              puedeSiguiente={paginacion.puedeSiguiente && !cargando}
              onAnterior={paginacion.irAAnterior}
              onSiguiente={paginacion.irASiguiente}
            />
          </div>
        )}
      </div>

      {(creando || editando) && (
        <Modal
          onClose={cerrarFormulario}
          wide
          closeOnBackdrop={false}
          aria-label={editando ? t("novedades.admin.editTitle") : t("novedades.admin.newButton")}
        >
          <div className="p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {editando ? t("novedades.admin.editTitle") : t("novedades.admin.newButton")}
            </h2>

            {errorMsg && (
              <Alert type="error" message={errorMsg} onClose={() => setErrorMsg(null)} />
            )}

            {!editando ? (
              <div>
                {/* Grupo de botones mutuamente excluyentes, no un control
                    único — role="radiogroup" + aria-labelledby asocia el
                    texto descriptivo, role="radio" + aria-checked en cada
                    botón comunica cuál está elegido (antes solo con una
                    clase CSS; mismo patrón corregido en
                    AdminConjuntoComunicadosPage.tsx). */}
                <span
                  id="novedad-alcance-label"
                  className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5"
                >
                  {t("novedades.admin.fields.alcance")} <span className="text-red-500">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="novedad-alcance-label"
                  className="grid grid-cols-2 gap-2"
                >
                  {ALCANCES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={form.alcance === a}
                      onClick={() => setForm({ ...form, alcance: a })}
                      className={`touch-target-h cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        form.alcance === a
                          ? "border-accent-500 bg-accent-50 text-accent-700 dark:bg-accent-300/10 dark:text-accent-400"
                          : "border-gray-200 text-gray-600 hover:border-accent-300 dark:border-night-line dark:text-gray-300"
                      }`}
                    >
                      {t(`novedades.alcances.${a}`)}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-gray-50 px-4 py-3 dark:bg-night-field/60">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {t("novedades.admin.fields.alcance")}
                </p>
                <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {t(`novedades.alcances.${editando.alcance}`)}
                  {" · "}
                  {editando.conjuntos.length === 0
                    ? t("novedades.admin.destino.allConjuntos")
                    : editando.conjuntos.map((c) => c.nombre_conjunto).join(", ")}
                </p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {t("novedades.admin.alcanceNoEditable")}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {t("novedades.admin.conjunto.notEditable")}
                </p>
              </div>
            )}

            {!editando && (
              <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-400/30 dark:bg-indigo-400/10">
                <div className="flex items-center justify-between gap-2">
                  <span
                    id="novedad-conjunto-label"
                    className="text-xs font-bold text-indigo-900 dark:text-indigo-200"
                  >
                    {t("novedades.admin.conjunto.label")} <span className="text-red-500">*</span>{" "}
                    <span className="font-medium text-gray-500 dark:text-gray-400">
                      — {t("novedades.admin.conjunto.question")}
                    </span>
                  </span>
                  {form.modoConjunto === "elegir" && form.conjuntos.length > 0 && (
                    <span className="shrink-0 text-[0.6875rem] font-bold text-indigo-700 dark:text-indigo-300">
                      {t("novedades.admin.conjunto.count", { count: form.conjuntos.length })}
                    </span>
                  )}
                </div>

                <div
                  role="radiogroup"
                  aria-labelledby="novedad-conjunto-label"
                  className="grid grid-cols-2 gap-2"
                >
                  {(["elegir", "todos"] as const).map((modo) => (
                    <button
                      key={modo}
                      type="button"
                      role="radio"
                      aria-checked={form.modoConjunto === modo}
                      onClick={() => setForm({ ...form, modoConjunto: modo })}
                      className={`touch-target-h cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        form.modoConjunto === modo
                          ? "border-indigo-600 bg-indigo-100 text-indigo-900 dark:bg-indigo-400/15 dark:text-indigo-200"
                          : "border-gray-200 bg-white text-gray-500 hover:border-indigo-300 dark:border-night-line dark:bg-night-panel dark:text-gray-400"
                      }`}
                    >
                      {modo === "elegir"
                        ? t("novedades.admin.conjunto.pick")
                        : t("novedades.admin.conjunto.all")}
                    </button>
                  ))}
                </div>

                {form.modoConjunto === "elegir" ? (
                  <div className="space-y-2">
                    <ConjuntoComboboxMultiple
                      value={form.conjuntos}
                      onChange={(c) => setForm({ ...form, conjuntos: c })}
                      fetchOptions={fetchConjuntos}
                      placeholder={t("novedades.admin.conjunto.searchPlaceholder")}
                      ariaLabel={t("novedades.admin.conjunto.label")}
                      loadingLabel={t("novedades.admin.conjunto.searching")}
                      emptyLabel={t("novedades.admin.conjunto.noResults")}
                    />
                    {form.conjuntos.length === 0 && (
                      <p
                        role="status"
                        className="text-xs font-semibold text-amber-700 dark:text-amber-200"
                      >
                        {t("novedades.admin.conjunto.pickAtLeastOne")}
                      </p>
                    )}
                  </div>
                ) : (
                  <div
                    role="status"
                    className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold leading-snug text-amber-800 dark:border-amber-300/30 dark:bg-amber-400/10 dark:text-amber-200"
                  >
                    <TriangleAlert className="icon-sm mt-px shrink-0 icon-appear icon-shake" />
                    {t("novedades.admin.conjunto.massWarning")}
                  </div>
                )}

                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {t("novedades.admin.conjunto.example")}
                </p>
              </div>
            )}

            <div>
              <label
                htmlFor="novedad-texto"
                className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5"
              >
                {t("novedades.admin.fields.texto")} <span className="text-red-500">*</span>
              </label>
              <textarea
                id="novedad-texto"
                value={form.texto}
                onChange={(e) => setForm({ ...form, texto: e.target.value })}
                maxLength={NOVEDAD_TEXTO_MAX_LENGTH}
                aria-describedby="novedad-texto-contador"
                rows={5}
                className="focus-ring w-full rounded-lg border border-edge bg-gray-50 px-4 py-2.5 text-sm text-gray-900 focus:border-accent-500 dark:border-night-edge dark:bg-night-field dark:text-white"
              />
              <ContadorCaracteres
                id="novedad-texto-contador"
                actual={form.texto.length}
                max={NOVEDAD_TEXTO_MAX_LENGTH}
              />
            </div>

            <div>
              <label
                htmlFor="novedad-fecha-expiracion"
                className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5"
              >
                {t("novedades.admin.fields.fechaExpiracion")}
              </label>
              <input
                id="novedad-fecha-expiracion"
                type="date"
                value={form.fecha_expiracion}
                min={rangoFecha.min}
                max={rangoFecha.max}
                onChange={(e) => setForm({ ...form, fecha_expiracion: e.target.value })}
                onBlur={validarFechaExpiracion}
                aria-invalid={!!errorFechaExpiracion}
                aria-describedby={
                  errorFechaExpiracion ? "novedad-fecha-expiracion-error" : undefined
                }
                className={`w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-sm text-gray-900 dark:bg-night-field dark:text-white ${
                  errorFechaExpiracion
                    ? "focus:outline-none focus:ring-1 border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-400"
                    : "focus-ring border-edge focus:border-accent-500 dark:border-night-edge"
                }`}
              />
              <FechaEnPalabras valor={form.fecha_expiracion} frase="novedades.admin.expiraEl" />
              {errorFechaExpiracion && (
                <p
                  id="novedad-fecha-expiracion-error"
                  className="mt-1 text-sm text-red-600 dark:text-red-300"
                  role="alert"
                >
                  {errorFechaExpiracion}
                </p>
              )}
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {t("novedades.admin.fields.fechaExpiracionHint")}
              </p>
            </div>

            {/* "Más opciones": todo lo que no hace falta para un aviso rápido
                de solo texto queda recogido por defecto. */}
            <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-night-line">
              <button
                type="button"
                onClick={() => setMasOpciones((v) => !v)}
                aria-expanded={masOpciones}
                aria-controls="novedad-mas-opciones"
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left"
              >
                <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                  {t("novedades.admin.moreOptions.title")}{" "}
                  <span className="font-medium text-gray-500 dark:text-gray-400">
                    — {t("novedades.admin.moreOptions.hint")}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {masOpciones
                    ? t("novedades.admin.moreOptions.hide")
                    : t("novedades.admin.moreOptions.show")}
                  <ChevronDown
                    className={`icon-sm transition-transform ${masOpciones ? "rotate-180" : ""}`}
                  />
                </span>
              </button>

              {masOpciones && (
                <div
                  id="novedad-mas-opciones"
                  className="space-y-4 border-t border-gray-100 px-4 pb-4 pt-3 dark:border-night-line"
                >
                  <GuiaApoyoField
                    label={t("novedades.admin.fields.urlAdjunto")}
                    value={form.url_adjunto}
                    onChange={(url) => setForm({ ...form, url_adjunto: url })}
                  />

                  <div>
                    <label
                      htmlFor="novedad-url-video"
                      className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5"
                    >
                      {t("novedades.admin.fields.urlVideo")}
                    </label>
                    <input
                      id="novedad-url-video"
                      value={form.url_video}
                      onChange={(e) => {
                        setForm({ ...form, url_video: e.target.value });
                        setErrorVideo("");
                      }}
                      onBlur={validarVideo}
                      maxLength={ENLACE_MAX_LENGTH}
                      placeholder="https://www.youtube.com/watch?v=..."
                      aria-invalid={!!errorVideo}
                      aria-describedby={errorVideo ? "novedad-url-video-error" : undefined}
                      className={`w-full rounded-lg border bg-gray-50 px-4 py-2.5 text-sm text-gray-900 dark:bg-night-field dark:text-white ${
                        errorVideo
                          ? "focus:outline-none focus:ring-1 border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-400"
                          : "focus-ring border-edge focus:border-accent-500 dark:border-night-edge"
                      }`}
                    />
                    {errorVideo && (
                      <p
                        id="novedad-url-video-error"
                        className="mt-1 text-sm text-red-600 dark:text-red-300"
                        role="alert"
                      >
                        {errorVideo}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <Button variant="secondary" fullWidth onClick={cerrarFormulario}>
                {t("common.cancel")}
              </Button>
              <Button
                variant="primary"
                fullWidth
                onClick={guardar}
                disabled={guardando || formularioIncompleto}
              >
                {guardando
                  ? t("common.saving")
                  : formularioIncompleto
                    ? t("common.formIncomplete")
                    : t("common.save")}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {aArchivar && (
        <ConfirmModal
          icon={Archive}
          variant="danger"
          ariaLabel={t("novedades.admin.archiveConfirm.ariaLabel")}
          title={t("novedades.admin.archiveConfirm.title")}
          description={t("novedades.admin.archiveConfirm.warning")}
          confirmLabel={t("novedades.admin.archiveConfirm.confirm")}
          onConfirm={confirmarArchivar}
          isConfirming={archivando}
          onClose={() => setAArchivar(null)}
        />
      )}
    </div>
  );
}
