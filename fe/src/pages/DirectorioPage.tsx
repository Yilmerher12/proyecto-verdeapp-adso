import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import {
  Phone,
  Map as MapIcon,
  HardHat,
  Warehouse,
  MessageCircle,
  Info,
  Search,
  X,
  TriangleAlert,
} from "lucide-react";
import { useAvisoCerradoEnSesion } from "@/hooks/useAvisoCerradoEnSesion";
import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import { Alert } from "@/components/ui/Alert";
import { EmptyState } from "@/components/ui/EmptyState";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { TablaPuntosAcopio } from "@/components/TablaPuntosAcopio";
import { Paginacion } from "@/components/ui/Paginacion";
import { usePaginacion } from "@/hooks/usePaginacion";
import type { components } from "@/types/esquemaApi";

interface Localidad {
  id_localidad: number;
  nombre_localidad: string;
}

type Reciclador = components["schemas"]["RecicladorDirectorioResponse"];

type PuntoAcopio = components["schemas"]["PuntoAcopioDirectorioResponse"];

type TabId = "recicladores" | "puntos";

interface DirectorioPageProps {
  soloAcopio?: boolean;
}

// ¿Qué? Cuántos puntos pide cada página al servidor.
const TAMANO_PAGINA = 20;
// ¿Qué? Espera, en ms, desde la última tecla antes de pedir la búsqueda al servidor (mismo valor que AdminDashboard).
const ESPERA_BUSQUEDA_MS = 350;

export function DirectorioPage({ soloAcopio = false }: DirectorioPageProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const [tab, setTab] = useState<TabId>(soloAcopio ? "puntos" : "recicladores");
  const [localidades, setLocalidades] = useState<Localidad[]>([]);
  // ¿Qué? La pestaña Recicladores queda fija a la localidad del residente
  //       (HU-006/CA-006.6) — por eso tiene su propio estado, separado del
  //       de Puntos de Acopio, que sigue siendo un filtro libre.
  // ¿Impacto? Cambiar de pestaña no se pisa entre sí: elegir otra localidad
  //           en Puntos de Acopio no afecta lo que se ve en Recicladores.
  const [localidadPropiaId, setLocalidadPropiaId] = useState<number | "">("");
  const [localidadPropiaNombre, setLocalidadPropiaNombre] = useState<string | null>(null);
  const [localidadPuntosId, setLocalidadPuntosId] = useState<number | "">("");
  const [localidadCargada, setLocalidadCargada] = useState(false);
  const [recicladores, setRecicladores] = useState<Reciclador[]>([]);
  // ¿Qué? Solo la página de puntos que se ve y cuántos hay en total con ese filtro (issue #664: el
  //       inventario de la UAESP trae cientos, así que el servidor entrega la lista por páginas).
  const [puntos, setPuntos] = useState<PuntoAcopio[]>([]);
  const [totalPuntos, setTotalPuntos] = useState(0);
  const paginacion = usePaginacion(TAMANO_PAGINA, totalPuntos);
  const { offset, reiniciar } = paginacion;
  // ¿Qué? Búsqueda por nombre o dirección, y fila desplegada de la tabla de puntos.
  // ¿Para qué? El filtro de localidad y la búsqueda se hacen en el servidor. "busquedaEscrita" es lo que hay
  //           en el cuadro; "busquedaPuntos" es lo que se pide, 350 ms después de la última tecla.
  // ¿Impacto? La fila abierta se cierra al cambiar de pestaña, de localidad, de búsqueda o de página.
  const [busquedaEscrita, setBusquedaEscrita] = useState("");
  const [busquedaPuntos, setBusquedaPuntos] = useState("");
  const [puntoAbiertoId, setPuntoAbiertoId] = useState<string | null>(null);
  // ¿Qué? Antes empezaba en "false". Mientras se resuelve la localidad del
  //       usuario (primer useEffect, antes de siquiera pedir el directorio),
  //       "cargandoDirectorio" se quedaba en false — el contenido caía en la
  //       rama de "sin resultados" un instante, antes de que el segundo
  //       useEffect empezara a cargar de verdad (RNF-004.3).
  // ¿Impacto? Ahora el indicador de carga se ve desde el primer render,
  //           hasta que el segundo useEffect lo apaga en su "finally".
  const [cargandoDirectorio, setCargandoDirectorio] = useState(true);
  const [errorDirectorio, setErrorDirectorio] = useState(false);

  // 1. Cargar localidades y detectar la del usuario en paralelo
  useEffect(() => {
    if (!user) return;

    Promise.all([
      axios.get<Localidad[]>(`${API_BASE_URL}/api/v1/geography/localidades`),
      axios.get(`${API_BASE_URL}/api/v1/users/me`),
    ])
      .then(([resLocalidades, resPerfil]) => {
        const lista: Localidad[] = resLocalidades.data;
        setLocalidades(lista);

        const nombreLocalidad: string | null = resPerfil.data.nombre_localidad;
        if (nombreLocalidad) {
          const match = lista.find((l) => l.nombre_localidad === nombreLocalidad);
          if (match) {
            setLocalidadPropiaId(match.id_localidad);
            setLocalidadPropiaNombre(match.nombre_localidad);
            // ¿Qué? Puntos de Acopio arranca preseleccionado en la misma
            //       localidad por conveniencia, pero a diferencia de
            //       Recicladores, aquí sí se puede cambiar libremente.
            setLocalidadPuntosId(match.id_localidad);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLocalidadCargada(true));
  }, [user]);

  // 2a. Espera a que se deje de escribir antes de pedir la búsqueda al servidor. busquedaPedidaRef evita
  //     reiniciar la página (y repetir la petición) si el texto, ya sin espacios, no cambió.
  const busquedaPedidaRef = useRef("");
  useEffect(() => {
    const id = setTimeout(() => {
      const nueva = busquedaEscrita.trim();
      if (nueva === busquedaPedidaRef.current) return;
      busquedaPedidaRef.current = nueva;
      setBusquedaPuntos(nueva);
      setPuntoAbiertoId(null);
      reiniciar();
    }, ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [busquedaEscrita, reiniciar]);

  // 2b. Cargar recicladores cuando ya se resolvió la localidad y se está en esa pestaña
  useEffect(() => {
    if (!user || !localidadCargada || tab !== "recicladores") return;
    // ¿Qué? Reinicia "cargando"/"error" antes de disparar la petición que
    //       viene justo debajo, para que la pantalla muestre el estado de
    //       carga real de este nuevo filtro/tab en vez del resultado (o
    //       error) del anterior mientras la petición nueva está en vuelo.
    // ¿Para qué? La regla react-hooks/set-state-in-effect avisa por el
    //           patrón general de "setState sincrónico dentro de un
    //           effect", pero aquí no dispara un re-render en cascada
    //           real: es el mismo estado que ya se usa para pintar el
    //           spinner de esta misma petición, no un efecto secundario
    //           sobre otro estado no relacionado.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCargandoDirectorio(true);
    setErrorDirectorio(false);

    const params = localidadPropiaId ? { localidad_id: localidadPropiaId } : {};

    // ¿Qué? Antes el catch ponía la lista en [] — se veía exactamente igual
    //       que "no hay resultados para este filtro" (un caso real y válido).
    // ¿Impacto? Ahora un fallo de red/servidor muestra su propio aviso en
    //           vez de disfrazarse de búsqueda vacía.
    axios
      .get(`${API_BASE_URL}/api/v1/directorio/recicladores`, { params })
      .then((res) => setRecicladores(res.data))
      .catch(() => {
        setRecicladores([]);
        setErrorDirectorio(true);
      })
      .finally(() => setCargandoDirectorio(false));
  }, [tab, localidadPropiaId, localidadCargada, user]);

  // 2c. Cargar la página de puntos de acopio: cambia con la pestaña, la localidad, la búsqueda y la página.
  //     "cancelado" descarta una respuesta vieja que llega tarde (si escribes rápido, no debe pisar a la nueva).
  useEffect(() => {
    if (!user || !localidadCargada || tab !== "puntos") return;
    let cancelado = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCargandoDirectorio(true);
    setErrorDirectorio(false);

    const params = {
      ...(localidadPuntosId ? { localidad_id: localidadPuntosId } : {}),
      ...(busquedaPuntos ? { q: busquedaPuntos } : {}),
      limit: TAMANO_PAGINA,
      offset,
    };
    axios
      .get<components["schemas"]["PuntoAcopioDirectorioPagina"]>(
        `${API_BASE_URL}/api/v1/directorio/puntos-acopio`,
        { params },
      )
      .then((res) => {
        if (cancelado) return;
        setPuntos(res.data.items);
        setTotalPuntos(res.data.total);
      })
      .catch(() => {
        if (cancelado) return;
        setPuntos([]);
        setTotalPuntos(0);
        setErrorDirectorio(true);
      })
      .finally(() => {
        if (!cancelado) setCargandoDirectorio(false);
      });
    return () => {
      cancelado = true;
    };
  }, [tab, localidadPuntosId, busquedaPuntos, offset, localidadCargada, user]);

  const waLink = (tel: string) => `https://wa.me/57${tel.replace(/\D/g, "")}`;
  const callLink = (tel: string) => `tel:+57${tel.replace(/\D/g, "")}`;

  return (
    <div className={`${ANCHO_PAGINA.normal} space-y-6 pt-6`}>
      {/* ¿Qué? Tarjeta 1: título, subtítulo y controles (pestañas y filtros) juntos.
          ¿Para qué? Antes eran dos bloques sueltos (el título en una tarjeta y los controles flotando
                    debajo sobre el fondo de la página).
          ¿Impacto? El contenido (la lista) va en una segunda tarjeta, debajo. */}
      <div className="bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {soloAcopio ? t("appShell.nav.puntosAcopio") : t("appShell.nav.directorioGeneral")}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {soloAcopio ? t("directorio.subtitleAcopio") : t("directorio.subtitleGeneral")}
        </p>

        {/* Controles: tabs + filtro localidad */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {!soloAcopio && (
            // ¿Qué? En celular (375 px) las dos pestañas se reparten el ancho de la tarjeta en partes iguales (el
            //       texto largo baja a una segunda línea); desde `sm` van juntas, cada una del tamaño de su texto.
            // ¿Para qué? Con `whitespace-nowrap` las dos medían 326 px y se salían 22 px de la tarjeta de 278 px.
            <div className="grid w-full grid-cols-2 rounded-xl border border-gray-200 bg-white p-1 dark:border-night-line dark:bg-night-panel sm:flex sm:w-auto sm:shrink-0">
              {(
                [
                  {
                    id: "recicladores" as TabId,
                    label: t("directorio.tabs.recyclers"),
                    icon: <HardHat className="icon-md shrink-0" />,
                  },
                  {
                    id: "puntos" as TabId,
                    label: t("appShell.nav.puntosAcopio"),
                    icon: <Warehouse className="icon-md shrink-0" />,
                  },
                ] as const
              ).map(({ id, label, icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    setTab(id);
                    setPuntoAbiertoId(null);
                  }}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-sm font-medium leading-tight transition-colors sm:whitespace-nowrap sm:px-4 ${
                    tab === id
                      ? "bg-accent-700 text-white shadow-sm dark:bg-accent-300 dark:text-accent-950 dark:hover:bg-accent-200"
                      : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                  }`}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* ¿Qué? La pestaña Recicladores no deja elegir localidad — queda
            fija a la del residente (HU-006/CA-006.6), así que en vez de un
            <select> (que sugeriría que sí se puede cambiar) se muestra un
            indicador fijo. Puntos de Acopio sigue con el filtro libre. */}
          {tab === "recicladores" && !soloAcopio ? (
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 dark:border-night-line dark:bg-night-panel dark:text-gray-200">
              <MapIcon className="icon-md shrink-0 text-accent-600" />
              {localidadPropiaNombre
                ? t("directorio.ownLocality", { localidad: localidadPropiaNombre })
                : t("directorio.ownLocalityUnknown")}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[12.5rem]">
                <Search className="icon-md pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
                <input
                  type="search"
                  value={busquedaEscrita}
                  onChange={(e) => setBusquedaEscrita(e.target.value)}
                  aria-label={t("directorio.searchPoints")}
                  placeholder={t("directorio.searchPoints")}
                  className="focus-ring w-full rounded-lg border border-edge bg-white py-2 pl-9 pr-3 text-sm text-gray-900 dark:border-night-edge dark:bg-night-panel dark:text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <MapIcon className="icon-md shrink-0 text-accent-600" />
                <select
                  value={localidadPuntosId}
                  aria-label={t("adminPuntosAcopio.fields.locality")}
                  onChange={(e) => {
                    setLocalidadPuntosId(e.target.value === "" ? "" : Number(e.target.value));
                    setPuntoAbiertoId(null);
                    reiniciar();
                  }}
                  className="focus-ring min-w-0 max-w-full cursor-pointer rounded-lg border border-edge bg-white px-3 py-2 text-sm text-gray-700 dark:border-night-edge dark:bg-night-panel dark:text-gray-200"
                >
                  <option value="">{t("directorio.allLocalities")}</option>
                  {localidades.map((l) => (
                    <option key={l.id_localidad} value={l.id_localidad}>
                      {l.nombre_localidad}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contenido */}
      {tab === "recicladores" && !soloAcopio ? (
        // ¿Qué? Tarjeta 2 de la pestaña Recicladores: arriba la franja con el aviso "¿Qué es este directorio?"
        //       (se puede cerrar con la X y queda un enlace con su título; solo se recuerda en la sesión) y
        //       debajo la lista, una fila por reciclador con Llamar y WhatsApp a la vista.
        // ¿Para qué? Antes eran tarjetas sueltas en dos columnas con la localidad repetida en cada una (ya
        //           está fija arriba) y el aviso flotando como otro bloque.
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-night-line dark:bg-night-card">
          <div className="border-b border-gray-100 dark:border-night-line">
            <InfoBanner
              enFranja
              id="directorio-recicladores"
              titulo={t("directorio.infoRecicladores.titulo")}
              descripcion={t("directorio.infoRecicladores.descripcion")}
              paraQueSirve={t("directorio.infoRecicladores.paraQueSirve")}
              fuenteTexto={t("directorio.infoRecicladores.fuenteTexto")}
            />
          </div>
          {cargandoDirectorio ? (
            <Esqueleto mensaje={t("common.loading")} variante="filas" cantidad={3} />
          ) : errorDirectorio ? (
            <div className="p-4">
              <Alert type="error" message={t("common.loadError")} />
            </div>
          ) : recicladores.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={HardHat} message={t("directorio.emptyRecyclers")} />
            </div>
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-night-line">
              {recicladores.map((r) => (
                <FilaReciclador
                  key={r.id_reciclador}
                  reciclador={r}
                  waLink={waLink}
                  callLink={callLink}
                />
              ))}
            </ul>
          )}
        </div>
      ) : !errorDirectorio && puntos.length > 0 ? (
        // ¿Qué? La tabla se queda con las filas de antes mientras llega la página nueva (no parpadea con cada tecla).
        <TablaPuntosAcopio
          puntos={puntos}
          variante="lectura"
          abiertoId={puntoAbiertoId}
          onAlternar={(id) => setPuntoAbiertoId((actual) => (actual === id ? null : id))}
          encabezado={<FranjaEca soloAcopio={soloAcopio} />}
          pie={
            <Paginacion
              desde={paginacion.desde}
              hasta={paginacion.hasta}
              total={totalPuntos}
              pagina={paginacion.pagina}
              totalPaginas={paginacion.totalPaginas}
              puedeAnterior={paginacion.puedeAnterior}
              puedeSiguiente={paginacion.puedeSiguiente}
              onAnterior={() => {
                setPuntoAbiertoId(null);
                paginacion.irAAnterior();
              }}
              onSiguiente={() => {
                setPuntoAbiertoId(null);
                paginacion.irASiguiente();
              }}
            />
          }
        />
      ) : (
        // ¿Qué? Tarjeta 2 sin tabla (cargando, error o sin resultados): mantiene la misma franja arriba.
        // ¿Para qué? Que la nota de la fuente (UAESP) se vea siempre, también cuando no hay filas.
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white dark:border-night-line dark:bg-night-card">
          <FranjaEca soloAcopio={soloAcopio} />
          <div className="p-4">
            {cargandoDirectorio ? (
              <Esqueleto mensaje={t("common.loading")} variante="filas" cantidad={3} />
            ) : errorDirectorio ? (
              <Alert type="error" message={t("common.loadError")} />
            ) : !busquedaPuntos ? (
              <EmptyState icon={Warehouse} message={t("directorio.emptyPoints")} />
            ) : (
              <EmptyState icon={Search} message={t("directorio.noPointsMatch")} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ¿Qué? Enlaces oficiales que indicó la UAESP en el oficio 20265000367901 (comprobados el 2026-12-03).
// ¿Para qué? El RUOR lista las organizaciones de recicladores con su correo; el SUI de la Superservicios
//           trae el estado de operación que el inventario de la UAESP no tiene.
// ¿Impacto? Si la UAESP cambia la dirección, el enlace deja de abrir: revisar al consultar el inventario nuevo.
const URL_RUOR =
  "https://www.uaesp.gov.co/content/generalidades-del-registro-unico-organizaciones-registradores-segun-tipologia-ruor";
const URL_SUI =
  "https://sui.superservicios.gov.co/Reportes/Filtro?field_sspd_sui_reporte_categoria_value=3&field_sspd_sui_reporte_entidad_value=2";

// ¿Qué? Franja que va arriba de la lista de puntos de acopio, dentro de su tarjeta: el aviso "¿Qué es una
//       ECA?" (se puede cerrar y queda un enlace) y, siempre visible, la nota de procedencia.
// ¿Para qué? La nota cita a la UAESP como fuente del inventario (la licencia que dio la UAESP exige nombrarla,
//           no enlazarla), dice de qué fecha es el inventario (11 de septiembre de 2023) y aclara que estar en la
//           lista no garantiza que la ECA esté abierta hoy ni qué materiales recibe: el inventario no trae
//           estado de funcionamiento ni materiales. Debajo van los enlaces al RUOR y al SUI.
// ¿Impacto? El texto del Residente dice que cualquier persona puede llevar residuos aprovechables a una ECA
//           (la UAESP lo confirmó en el oficio 20265000341921, issue #500). La nota NO se puede cerrar.
function FranjaEca({ soloAcopio }: { soloAcopio: boolean }) {
  const { t } = useTranslation();
  return (
    <div className="border-b border-gray-100 dark:border-night-line">
      <InfoBanner
        enFranja
        id="directorio-eca"
        titulo={t("directorio.infoPuntos.titulo")}
        descripcion={t(
          soloAcopio
            ? "directorio.infoPuntos.descripcionReciclador"
            : "directorio.infoPuntos.descripcionResidente",
        )}
      />
      <p className="flex items-start gap-2 border-t border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-800 dark:border-amber-300/30 dark:bg-amber-400/10 dark:text-amber-200">
        <TriangleAlert className="icon-sm mt-0.5 shrink-0" aria-hidden="true" />
        <span>{t("directorio.infoPuntos.nota")}</span>
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1 px-5 py-2 text-xs">
        <a href={URL_RUOR} target="_blank" rel="noopener noreferrer" className="link-text">
          {t("directorio.infoPuntos.enlaceRuor")}
        </a>
        <a href={URL_SUI} target="_blank" rel="noopener noreferrer" className="link-text">
          {t("directorio.infoPuntos.enlaceSui")}
        </a>
      </p>
    </div>
  );
}

// ¿Qué? Caja informativa compartida por las 2 pestañas del directorio, con
//       la misma estructura (qué es / para qué sirve / de dónde viene) pero
//       contenido distinto según el tipo de dato. Se puede cerrar con la X.
// ¿Para qué? Usa los tokens accent-* de la marca (no el Alert genérico de
//           tipo "info", que es azul neutro) para que se sienta parte del
//           sistema de diseño de VerdeApp, no una alerta del navegador.
//           Cerrada, queda un enlace con el título para volver a abrirla.
// ¿Impacto? Sin esto, alguien nuevo en el directorio no tiene forma de
//           saber, por ejemplo, qué es una ECA. La preferencia solo dura la
//           sesión (ver useAvisoCerradoEnSesion): en cada inicio de sesión
//           vuelve a mostrarse.
function InfoBanner({
  id,
  titulo,
  descripcion,
  paraQueSirve,
  fuenteTexto,
  enFranja = false,
}: {
  id: string;
  titulo: string;
  descripcion: string;
  paraQueSirve?: string;
  fuenteTexto?: string;
  /** ¿Qué? Dentro de la tarjeta de la lista: sin esquinas ni borde propios, a todo el ancho. */
  enFranja?: boolean;
}) {
  const { t } = useTranslation();
  const { cerrado, cerrar, reabrir } = useAvisoCerradoEnSesion(id);

  if (cerrado) {
    const enlace = (
      <button
        type="button"
        onClick={reabrir}
        className="link-text inline-flex cursor-pointer items-center gap-1.5 text-sm"
      >
        <Info className="icon-sm" aria-hidden="true" />
        {titulo}
      </button>
    );
    return enFranja ? <div className="px-5 py-3">{enlace}</div> : enlace;
  }

  return (
    <div
      className={
        enFranja
          ? "bg-accent-50 px-5 py-4 dark:bg-accent-300/10"
          : "rounded-2xl border border-accent-200 bg-accent-50 p-4 dark:border-accent-300/40 dark:bg-accent-300/10"
      }
    >
      <div className="flex gap-3">
        <Info className="icon-lg mt-0.5 shrink-0 text-accent-600 dark:text-accent-400" />
        <div className="min-w-0 flex-1 space-y-1.5 text-sm">
          <p className="font-semibold text-accent-900 dark:text-accent-200">{titulo}</p>
          <p className="text-accent-800/90 dark:text-accent-300/90">{descripcion}</p>
          {paraQueSirve && (
            <p className="text-accent-800/90 dark:text-accent-300/90">{paraQueSirve}</p>
          )}
          {fuenteTexto && (
            <p className="text-xs text-accent-800 dark:text-accent-300">{fuenteTexto}</p>
          )}
        </div>
        <button
          type="button"
          onClick={cerrar}
          aria-label={t("common.close")}
          title={t("common.close")}
          className="touch-target-h -mr-1 -mt-1 flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-lg px-1.5 text-accent-700 transition-colors hover:bg-accent-100 dark:text-accent-300 dark:hover:bg-accent-300/15"
        >
          <X className="icon-md" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// ¿Qué? Una fila de la lista de recicladores: nombre, asociación (si tiene) y, a la derecha, Llamar y
//       WhatsApp. Si el reciclador no comparte su teléfono, en su lugar dice "No comparte su teléfono".
// ¿Para qué? Lo que el Residente viene a hacer aquí es contactar: los dos botones quedan siempre a la vista,
//           sin desplegar nada. La localidad no se escribe porque la lista ya es de la localidad fija de arriba.
// ¿Impacto? El backend solo manda el teléfono si el reciclador activó `mostrar_contacto_directorio`; sin
//           teléfono es una decisión del reciclador, no un dato faltante.
function FilaReciclador({
  reciclador: r,
  waLink,
  callLink,
}: {
  reciclador: Reciclador;
  waLink: (t: string) => string;
  callLink: (t: string) => string;
}) {
  const { t } = useTranslation();
  const nombre = `${r.nombre} ${r.apellidos}`;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 dark:bg-teal-400/15">
          <HardHat className="icon-lg text-teal-700 dark:text-teal-300" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-gray-900 dark:text-white">
            {nombre}
          </p>
          {r.asociacion && (
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{r.asociacion}</p>
          )}
        </div>
      </div>

      {r.numero_telefonico ? (
        <div className="flex gap-2">
          <a
            href={callLink(r.numero_telefonico)}
            aria-label={`${t("directorio.call")} ${nombre}`}
            className="touch-target-h flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-night-line dark:text-gray-300 dark:hover:bg-night-hover"
          >
            <Phone className="icon-sm" aria-hidden="true" />
            {t("directorio.call")}
          </a>
          <a
            href={waLink(r.numero_telefonico)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`WhatsApp ${nombre}`}
            className="touch-target-h flex items-center justify-center gap-1.5 rounded-lg bg-accent-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-accent-600 dark:bg-accent-300 dark:text-accent-950 dark:hover:bg-accent-200"
          >
            <MessageCircle className="icon-sm" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      ) : (
        <p className="text-xs text-gray-500 dark:text-gray-400">{t("directorio.noPhone")}</p>
      )}
    </li>
  );
}
