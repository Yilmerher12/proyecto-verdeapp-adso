import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { useState, useEffect, Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import {
  Database,
  UserPlus,
  Search,
  ChevronLeft,
  ChevronRight,
  Building,
  UserX,
  UserCheck,
  Eye,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  BellRing,
  ChartColumn,
  Map as MapIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useSolicitudesPendientes } from "@/hooks/useSolicitudesPendientes";
import { ROLE_THEME } from "@/config/roleTheme";
import { RoleId } from "@/types/auth";
import axios from "axios";
import { API_BASE_URL } from "@/api/axios";
import { Alert } from "@/components/ui/Alert";
import { ContenidoRecargable } from "@/components/ui/ContenidoRecargable";
import { Spinner } from "@/components/ui/Spinner";
import { Modal } from "@/components/ui/Modal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { MenuAcciones, type OpcionMenu } from "@/components/ui/MenuAcciones";
import { InvitarAdminConjuntoForm } from "@/components/InvitarAdminConjuntoForm";
import { AsignarConjuntoAdicionalForm } from "@/components/AsignarConjuntoAdicionalForm";
import { ConjuntoCombobox } from "@/components/ui/ConjuntoCombobox";
import type { ConjuntoOption } from "@/components/ui/ConjuntoCombobox";
import { PerfilUsuarioDetalle } from "@/components/PerfilUsuarioDetalle";
import { cambiarHabilitado, MOTIVO_MAX_LENGTH } from "@/lib/adminUsuariosApi";
import { formatearFechaCreacion } from "@/lib/dateFormat";
import { Button } from "@/components/ui/Button";

interface ResidenteRow {
  Correo: string;
  Nombre: string;
  Apellido: string;
  Conjunto: string;
  Bloque: string;
  Apartamento: string;
  Habilitado: boolean;
  Fecha_Desactivacion?: string | null;
  Motivo_Desactivacion?: string | null;
}

interface RecicladorRow {
  Correo: string;
  Nombre_Completo: string;
  Asociacion: string;
  Habilitado: boolean;
  Fecha_Desactivacion?: string | null;
  Motivo_Desactivacion?: string | null;
}

interface AdminConjuntoRow {
  Correo: string;
  Nombre: string;
  Apellido: string;
  Teléfono: string;
  Conjuntos: string;
  Habilitado: boolean;
  Fecha_Desactivacion?: string | null;
  Motivo_Desactivacion?: string | null;
}

type TabUsuarios = "residentes" | "recicladores" | "administradores";
type OrderDir = "asc" | "desc";

// ¿Qué? Filas por página — el mismo número que ya se manda como límite al
//       backend en cada endpoint.
// ¿Para qué? 8 en vez de 10: con las 3 tarjetas de resumen nuevas arriba
//           (Administradores / Solicitudes / Totales), la tabla ya arranca
//           más abajo en la pantalla que antes — un ancho de página más
//           chico ayuda a que quepa completa sin bajar tanto, sin perder
//           el propósito real de la paginación (nunca traer todo de golpe).
const TAMANO_PAGINA = 8;

// Íconos de rol desde roleTheme (una sola fuente): encabezado y pestañas de usuarios.
const AdminIcon = ROLE_THEME[RoleId.ADMIN_SISTEMA].Icon;
const ResidenteIcon = ROLE_THEME[RoleId.RESIDENTE].Icon;
const RecicladorIcon = ROLE_THEME[RoleId.RECICLADOR].Icon;
const AdminConjuntoIcon = ROLE_THEME[RoleId.ADMIN_CONJUNTO].Icon;

const ENDPOINT_POR_TAB: Record<TabUsuarios, string> = {
  residentes: "vista-residentes",
  recicladores: "sp-recicladores",
  administradores: "administradores-conjunto",
};

export function AdminDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  // ¿Qué? "Invitar administrador" y "Asignar conjunto adicional" abren cada
  //       una su propio <Modal> en vez de expandirse dentro de la tarjeta.
  //       Antes, al expandir el formulario inline, esa tarjeta crecía mucho
  //       más que la de al lado (que no cambia de tamaño) y quedaba un
  //       hueco enorme junto al formulario largo — con un modal, las dos
  //       tarjetas de la fila SIEMPRE se ven igual de compactas, sin
  //       importar si el admin está usando una, la otra, ninguna o ambas.
  const [mostrarModalInvitar, setMostrarModalInvitar] = useState(false);
  const [mostrarModalAsignar, setMostrarModalAsignar] = useState(false);

  // ¿Qué? Antes había 3 tablas potencialmente pidiendo miles de filas cada
  //       una, sin buscador ni paginación. Ahora solo se pide la pestaña
  //       activa, con búsqueda + filtro de conjunto + paginación — el
  //       mismo patrón de "pestañas por tipo + filtro compartido" que ya
  //       usa el Directorio (DirectorioPage.tsx).
  const [tab, setTab] = useState<TabUsuarios>("residentes");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  // ¿Qué? Filtro de Conjunto — mismo patrón que ya usa
  //       InvitarAdminConjuntoForm (ConjuntoCombobox con búsqueda, nunca un
  //       <select> con miles de opciones de golpe).
  // ¿Qué? Issue #596: la Localidad vuelve como filtro OPCIONAL. Si se elige, el buscador de conjunto
  //       solo trae conjuntos de esa localidad y la tabla se acota a ella; si no, todo funciona como antes.
  // ¿Para qué? Con miles de conjuntos reales los nombres se repiten entre localidades; acotar por
  //           localidad ayuda, pero obligarla frenaría a quien ya sabe el nombre del conjunto.
  const [localidadId, setLocalidadId] = useState<number | "">("");
  const [localidades, setLocalidades] = useState<
    { id_localidad: number; nombre_localidad: string }[]
  >([]);
  const [conjuntoSeleccionado, setConjuntoSeleccionado] = useState<ConjuntoOption | null>(null);
  const [pagina, setPagina] = useState(0);
  // ¿Qué? Botón "Inactivos": apagado muestra todas las cuentas, encendido
  //       solo las desactivadas. Se queda encendido al cambiar de pestaña.
  const [soloInactivos, setSoloInactivos] = useState(false);
  // ¿Qué? Se incrementa cada vez que cambia el estado de una cuenta.
  // ¿Para qué? Vuelve a pedir la lista, los contadores y el perfil abierto,
  //           en vez de parchar filas a mano (con "Inactivos" encendido, una
  //           cuenta reactivada tiene que salir de la lista).
  const [version, setVersion] = useState(0);
  // ¿Qué? Correo de la fila desplegada con "Ver información" (solo una a la vez).
  // ¿Para qué? Antes el perfil se abría en un panel por el lado derecho; ahora
  //           la información se muestra dentro de la propia tabla.
  // ¿Impacto? Se cierra al cambiar de pestaña, de página o de filtro (ver
  //           cerrarFila), para no dejar abierta una fila que ya no se ve.
  const [filaExpandida, setFilaExpandida] = useState<string | null>(null);
  // ¿Qué? Cada pestaña tiene sus propias columnas ordenables, así que
  //       cambiar de pestaña reinicia el orden (ver cambiarTab) — sin
  //       columna elegida (orderBy null), el backend usa su propio orden
  //       por defecto (por nombre, ascendente).
  const [orderBy, setOrderBy] = useState<string | null>(null);
  const [orderDir, setOrderDir] = useState<OrderDir>("asc");

  const [residentesData, setResidentesData] = useState<ResidenteRow[]>([]);
  const [recicladoresData, setRecicladoresData] = useState<RecicladorRow[]>([]);
  const [administradoresData, setAdministradoresData] = useState<AdminConjuntoRow[]>([]);
  const [total, setTotal] = useState(0);

  // Antes solo mirábamos si la lista estaba vacía para decidir si mostrar
  // "Cargando datos..." — pero una lista vacía DE VERDAD (un conjunto sin
  // residentes todavía) se veía igual que "todavía no ha llegado la
  // respuesta", y el mensaje de "Cargando..." se quedaba ahí para siempre.
  // Con esto sí distinguimos "sigue cargando" de "ya cargó y no hay nada".
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  // ¿Qué? Issue #596: las solicitudes ya no se atienden en un modal de este panel; viven en su página
  //       (/admin/solicitudes). Aquí solo se avisa, con una franja, cuántas hay pendientes.
  // ¿Para qué? Mismo número que el contador del menú lateral (useSolicitudesPendientes).
  const solicitudesPendientes = useSolicitudesPendientes(!!user);

  // ¿Qué? Los 3 totales de la tarjeta "Totales del sistema" — una petición
  //       liviana (limit=1) a cada uno de los 3 listados que ya existen,
  //       solo para leer su "total"; no hace falta un endpoint nuevo.
  const [totales, setTotales] = useState<{
    residentes: number;
    recicladores: number;
    administradores: number;
  } | null>(null);
  // ¿Qué? true hasta que termina la primera petición de totales (con éxito o con error).
  // ¿Para qué? Issue #458: mientras llegan los números se ve un spinner en vez de un guion
  //           que parece un dato vacío. Si la petición falla, el guion se queda: no es "cargando".
  // ¿Impacto? Solo aplica a la primera carga; las actualizaciones posteriores no parpadean.
  const [cargandoTotales, setCargandoTotales] = useState(true);
  // ¿Qué? Cuántas cuentas inactivas hay en cada pestaña — para el botón
  //       "Inactivos" y el numerito rojo de cada pestaña.
  const [inactivos, setInactivos] = useState<Record<TabUsuarios, number> | null>(null);
  useEffect(() => {
    if (!user) return;
    const contar = (pestana: TabUsuarios, filtro?: { habilitado: boolean }) =>
      axios.get(`${API_BASE_URL}/api/v1/admin/${ENDPOINT_POR_TAB[pestana]}`, {
        params: { limit: 1, ...filtro },
      });
    Promise.all([
      contar("residentes"),
      contar("recicladores"),
      contar("administradores"),
      contar("residentes", { habilitado: false }),
      contar("recicladores", { habilitado: false }),
      contar("administradores", { habilitado: false }),
    ])
      .then(([res, rec, adm, resI, recI, admI]) => {
        setTotales({
          residentes: res.data.total,
          recicladores: rec.data.total,
          administradores: adm.data.total,
        });
        setInactivos({
          residentes: resI.data.total,
          recicladores: recI.data.total,
          administradores: admI.data.total,
        });
      })
      .catch(() => {})
      .finally(() => setCargandoTotales(false));
  }, [user, version]);

  // ¿Qué? Conjuntos verificados para el combobox — igual que
  //       InvitarAdminConjuntoForm, buscando por nombre y acotado a 20
  //       resultados para no traer miles de conjuntos de golpe.
  const fetchConjuntos = (query: string): Promise<ConjuntoOption[]> =>
    axios
      .get(`${API_BASE_URL}/api/v1/geography/conjuntos/todos`, {
        params: {
          search: query || undefined,
          limit: 20,
          ...(localidadId ? { id_localidad: localidadId } : {}),
        },
      })
      .then((res) => res.data)
      .catch(() => []);

  // ¿Qué? Catálogo de localidades para el filtro opcional (público, sin token).
  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/api/v1/geography/localidades`)
      .then((res) => setLocalidades(res.data))
      .catch(() => {});
  }, []);

  // ¿Qué? Búsqueda en tiempo real, con un pequeño "debounce" de 350ms.
  // ¿Para qué? Antes había que presionar Enter — funcional, pero incómodo.
  //           Sin el debounce, cada tecla dispararía su propia petición al
  //           backend (y una respuesta que llega tarde podría pisar a una
  //           más reciente). Esperar a que la persona deje de escribir por
  //           un instante evita ambas cosas.
  // ¿Impacto? setSearch/setPagina viven dentro del callback de
  //           setTimeout, no en el cuerpo del efecto — no dispara la regla
  //           de "no llamar setState directo en un efecto", porque no se
  //           ejecutan de forma síncrona durante el render.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPagina(0);
    }, 350);
    return () => clearTimeout(id);
  }, [searchInput]);

  // ¿Qué? Antes esto eran 2 llamadas fijas, sin header de Authorization
  //       (rebotaban con 401 siempre) y sin ningún parámetro — traían la
  //       tabla completa de un golpe, sin buscador ni paginación.
  // ¿Impacto? Ahora se pide solo la pestaña activa, con el token de
  //           sesión y los filtros — escala a miles de usuarios sin
  //           traerlos todos de una vez.
  useEffect(() => {
    if (!user) return;
    // ¿Qué? Reiniciar "cargando"/"error" antes de disparar la petición —
    //       mismo patrón exacto que ya usa DirectorioPage.tsx sin que la
    //       regla lo marque ahí. No forma un ciclo: ninguno de los dos
    //       estados es dependencia de este efecto.

    setCargando(true);
    setError(false);

    const params: Record<string, string | number> = {
      limit: TAMANO_PAGINA,
      offset: pagina * TAMANO_PAGINA,
    };
    if (search.trim()) params.search = search.trim();
    if (soloInactivos) params.habilitado = "false";
    if (conjuntoSeleccionado) params.conjunto_id = conjuntoSeleccionado.id_conjunto_residencial;
    if (localidadId) params.localidad_id = localidadId;
    if (orderBy) {
      params.order_by = orderBy;
      params.order_dir = orderDir;
    }

    axios
      .get(`${API_BASE_URL}/api/v1/admin/${ENDPOINT_POR_TAB[tab]}`, { params })
      .then((res) => {
        const { items, total: totalRes } = res.data as { items: unknown[]; total: number };
        if (tab === "residentes") setResidentesData(items as ResidenteRow[]);
        else if (tab === "recicladores") setRecicladoresData(items as RecicladorRow[]);
        else setAdministradoresData(items as AdminConjuntoRow[]);
        setTotal(totalRes);
      })
      .catch((err) => {
        console.error("Error cargando usuarios", err);
        setError(true);
      })
      .finally(() => setCargando(false));
  }, [
    user,
    tab,
    search,
    conjuntoSeleccionado,
    localidadId,
    soloInactivos,
    orderBy,
    orderDir,
    pagina,
    version,
  ]);

  // ¿Qué? Cada uno de estos manejadores cambia un filtro Y reinicia la
  //       página a la primera — evita quedar "varado" en una página que ya
  //       no tiene resultados con el filtro nuevo (antes esto vivía en un
  //       useEffect aparte, solo para llamar setPagina).
  const cerrarFila = () => setFilaExpandida(null);

  const cambiarTab = (nuevaTab: TabUsuarios) => {
    cerrarFila();
    setTab(nuevaTab);
    // ¿Qué? Cada pestaña tiene sus propias columnas — el orden de una no
    //       tiene sentido en la otra.
    setOrderBy(null);
    setOrderDir("asc");
    setPagina(0);
  };

  // ¿Qué? Clic en una columna nueva ordena ascendente; clic de nuevo sobre
  //       la misma invierte la dirección — sin un tercer estado "sin
  //       orden", que agregaría un ciclo más sin necesidad real.
  const ordenarPor = (columna: string) => {
    if (orderBy === columna) {
      setOrderDir((dir) => (dir === "asc" ? "desc" : "asc"));
    } else {
      setOrderBy(columna);
      setOrderDir("asc");
    }
    setPagina(0);
  };

  const alternarInactivos = () => {
    cerrarFila();
    setSoloInactivos((v) => !v);
    setPagina(0);
  };

  // ¿Qué? Al cambiar la localidad se limpia el conjunto elegido: podría ser de otra localidad.
  const cambiarLocalidad = (valor: number | "") => {
    cerrarFila();
    setLocalidadId(valor);
    setConjuntoSeleccionado(null);
    setPagina(0);
  };

  const cambiarConjunto = (valor: ConjuntoOption | null) => {
    cerrarFila();
    setConjuntoSeleccionado(valor);
    setPagina(0);
  };

  const alternarFila = (correo: string) =>
    setFilaExpandida((actual) => (actual === correo ? null : correo));

  // ¿Qué? El profesor pidió, en la sustentación, que esta vista permitiera
  //       HACER algo con los usuarios, no solo consultarlos — esta es esa
  //       primera acción: activar/desactivar una cuenta.
  // ¿Para qué? "confirmando" guarda el correo y el estado nuevo mientras se
  //           confirma en el modal, para no desactivar a nadie con un solo
  //           clic accidental.
  const [confirmando, setConfirmando] = useState<{ correo: string; nuevoEstado: boolean } | null>(
    null,
  );
  const [actualizando, setActualizando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  // ¿Qué? Motivo opcional al desactivar — se guarda junto con la fecha y se
  //       ve en la tabla y en el perfil.
  const [motivo, setMotivo] = useState("");

  const pedirConfirmacion = (correo: string, nuevoEstado: boolean) => {
    setMotivo("");
    setErrorAccion(null);
    setConfirmando({ correo, nuevoEstado });
  };

  const ejecutarCambioHabilitado = async () => {
    if (!confirmando || !user) return;
    setActualizando(true);
    setErrorAccion(null);
    try {
      await cambiarHabilitado(confirmando.correo, confirmando.nuevoEstado, motivo.trim());
      setVersion((v) => v + 1);
      setConfirmando(null);
    } catch {
      setErrorAccion(t("dashboards.admin.usersSection.status.updateError"));
    } finally {
      setActualizando(false);
    }
  };

  // ¿Qué? Encabezado ordenable compartido por las 3 tablas — clic para
  //       ordenar por esa columna, con una flecha que indica el estado:
  //       doble flecha tenue si no es la columna activa, flecha simple
  //       (▲/▼) si sí lo es.
  // ¿Para qué? Reutilizado en vez de repetir el mismo <button> + ícono en
  //           cada una de las columnas de las 3 tablas.
  const thOrdenable = (columna: string, label: string) => {
    const activo = orderBy === columna;
    // ¿Qué? aria-sort en el <th> (patrón WCAG para encabezados ordenables
    //       de tabla) + un aria-label del botón que anuncia el ESTADO
    //       actual (ordenado ascendente/descendente), no solo la acción
    //       "ordenar por X" — antes un lector de pantalla nunca se enteraba
    //       de si esa columna ya estaba ordenada ni en qué dirección.
    const ariaSort = activo ? (orderDir === "asc" ? "ascending" : "descending") : "none";
    const ariaLabel = activo
      ? t(
          orderDir === "asc"
            ? "dashboards.admin.usersSection.sortAriaAscending"
            : "dashboards.admin.usersSection.sortAriaDescending",
          { columna: label },
        )
      : t("dashboards.admin.usersSection.sortAria", { columna: label });
    return (
      <th
        className="px-5 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide"
        aria-sort={ariaSort}
      >
        <button
          type="button"
          onClick={() => ordenarPor(columna)}
          className="touch-target-h flex cursor-pointer items-center gap-1 transition-colors hover:text-gray-800 dark:hover:text-gray-200"
          aria-label={ariaLabel}
        >
          {label}
          {activo ? (
            orderDir === "asc" ? (
              <ArrowUp className="icon-sm" aria-hidden="true" />
            ) : (
              <ArrowDown className="icon-sm" aria-hidden="true" />
            )
          ) : (
            <ArrowUpDown className="icon-sm opacity-40" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  // ¿Qué? Celda compartida por las 3 tablas: la insignia de estado (solo
  //       lectura) y, si la cuenta está inactiva, desde cuándo y por qué.
  // ¿Para qué? El estado y las acciones van en columnas separadas (el kebab es
  //           la última): una insignia de color no debe confundirse con algo
  //           que se pueda pulsar.
  const celdaBadgeEstado = (
    habilitado: boolean,
    fecha?: string | null,
    motivoDesactivacion?: string | null,
  ) => (
    <td className="px-5 py-3">
      <span
        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
          habilitado
            ? "bg-accent-50 text-accent-700 dark:bg-accent-300/10 dark:text-accent-400"
            : "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300"
        }`}
      >
        {habilitado
          ? t("dashboards.admin.usersSection.status.active")
          : t("dashboards.admin.usersSection.status.inactive")}
      </span>
      {!habilitado && (
        <p className="mt-1 max-w-[16rem] text-xs text-gray-500 dark:text-gray-400">
          {fecha && (
            <span className="font-semibold text-gray-700 dark:text-gray-300">
              {formatearFechaCreacion(fecha)}
            </span>
          )}
          {fecha && " · "}
          {motivoDesactivacion
            ? `“${motivoDesactivacion}”`
            : t("dashboards.admin.usersSection.noReason")}
        </p>
      )}
    </td>
  );

  const celdaNombre = (nombre: string) => (
    <td className="px-5 py-3 text-sm font-medium text-gray-900 dark:text-white">{nombre}</td>
  );

  // ¿Qué? Última columna de las 3 tablas: el kebab con las acciones sobre esa
  //       cuenta. "Ver información" despliega la fila; Desactivar/Activar va
  //       aparte, en rojo, y solo si no es la propia cuenta del Admin (el
  //       backend rechaza desactivarse a sí mismo).
  // ¿Para qué? Antes era una columna "Acciones" con un botón por fila. Aquí
  //           caben las acciones que vengan (por ejemplo "Editar datos") como
  //           un grupo más del menú, sin agregar columnas.
  const celdaKebab = (correo: string, nombre: string, habilitado: boolean) => {
    const s = "dashboards.admin.usersSection";
    const grupos: OpcionMenu[][] = [
      [
        {
          id: "ver",
          label: t(`${s}.menu.viewInfo`),
          icon: Eye,
          onSelect: () => alternarFila(correo),
        },
      ],
    ];
    if (correo !== user?.email) {
      grupos.push([
        {
          id: "estado",
          label: habilitado ? t(`${s}.status.disable`) : t(`${s}.status.enable`),
          icon: habilitado ? UserX : UserCheck,
          peligrosa: habilitado,
          onSelect: () => pedirConfirmacion(correo, !habilitado),
        },
      ]);
    }
    return (
      <td className="px-3 py-3 text-right">
        <MenuAcciones ariaLabel={t(`${s}.menu.actionsFor`, { nombre })} grupos={grupos} />
      </td>
    );
  };

  // ¿Qué? Fila extra, debajo de la cuenta elegida, con su información completa.
  // ¿Para qué? El contenido va en un div pegajoso al borde izquierdo y tan ancho
  //           como el contenedor visible (100cqw), no como la tabla.
  // ¿Impacto? Con pantallas angostas la tabla tiene scroll horizontal; sin esto la
  //           información quedaría tan ancha como la tabla y cortada por la izquierda.
  const filaDetalle = (correo: string, columnas: number) =>
    filaExpandida === correo && (
      <tr className="bg-gray-50 dark:bg-night-inset/40">
        <td colSpan={columnas}>
          <div className="sticky left-0 w-[100cqw]">
            <PerfilUsuarioDetalle correo={correo} version={version} />
          </div>
        </td>
      </tr>
    );

  const fullName =
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() || t("roles.adminSistema");

  const totalPaginas = Math.max(1, Math.ceil(total / TAMANO_PAGINA));
  const desde = total === 0 ? 0 : pagina * TAMANO_PAGINA + 1;
  const hasta = Math.min(total, (pagina + 1) * TAMANO_PAGINA);

  // ¿Qué? +2 en cada caso por las columnas nuevas de Estado y Acciones.
  const colSpanActivo = tab === "recicladores" ? 5 : tab === "administradores" ? 6 : 6;

  // ¿Qué? Lo que se ve en lugar de cada total mientras no hay número: un spinner
  //       si la primera petición sigue en curso, o el guion si ya terminó sin datos.
  const indicadorTotal = cargandoTotales ? (
    <span role="status" className="inline-flex items-center justify-center">
      <Spinner size="sm" />
      <span className="sr-only">{t("common.loading")}</span>
    </span>
  ) : (
    "—"
  );

  return (
    <div className={`${ANCHO_PAGINA.normal} space-y-6 pt-6`}>
      {/* ¿Qué? Antes llevaba también un ícono grande (Shield) muy tenue de
          fondo, encima de la foto del panel.
          ¿Para qué? Con la foto de hoja detrás de todo el panel, ese
          segundo elemento decorativo se sentía como "dos fondos" a la vez
          — se quitó, dejando solo la foto (retroalimentación directa). */}
      <div className="relative overflow-hidden bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line p-6 shadow-sm">
        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-100 dark:bg-accent-300/10">
            <AdminIcon className="icon-xl text-accent-700 dark:text-accent-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t("dashboards.admin.title")}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {t("dashboards.common.welcomePrefix")}{" "}
              <span className="font-semibold text-gray-800 dark:text-gray-200 uppercase">
                {fullName}
              </span>
              .
            </p>
            <p className="text-xs text-accent-700 dark:text-accent-400 font-semibold mt-1">
              {user?.email}
            </p>
          </div>
        </div>
      </div>

      {/* ¿Qué? Franja de aviso (issue #596): aparece SOLO si hay solicitudes pendientes y lleva a su página.
          ¿Para qué? Reemplaza a la tarjeta "Solicitudes pendientes" con su modal: el panel solo avisa,
                    la atención de las solicitudes vive en /admin/solicitudes.
          ¿Impacto? Mismo número que el contador del menú lateral (ambos salen de useSolicitudesPendientes). */}
      {solicitudesPendientes.total !== null && solicitudesPendientes.total > 0 && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl bg-amber-400 p-4 text-amber-950 shadow-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-center gap-2 text-sm font-semibold">
            <BellRing className="icon-md shrink-0" aria-hidden="true" />
            {t("dashboards.admin.pendingRequests.withCount", {
              count: solicitudesPendientes.total,
            })}
          </p>
          <Link
            to="/admin/solicitudes"
            className="focus-ring touch-target-h inline-flex cursor-pointer items-center justify-center self-start rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-50 sm:self-auto"
          >
            {t("dashboards.admin.pendingRequests.viewButton")}
          </Link>
        </div>
      )}

      {/* Franja de resumen — Administradores de conjunto / Totales del sistema. Va ANTES de la tabla:
          primero las acciones y los números del sistema, y debajo el detalle de los usuarios. */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card">
          <div className="flex items-center gap-2">
            <UserPlus className="icon-md text-accent-600" />
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {t("dashboards.admin.inviteSection.title")}
            </h3>
          </div>
          <div className="flex flex-1 flex-col gap-2">
            <Button
              variant="primary"
              size="sm"
              type="button"
              onClick={() => setMostrarModalInvitar(true)}
            >
              {t("dashboards.admin.inviteSection.show")}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => setMostrarModalAsignar(true)}
            >
              {t("desvinculacion.asignarAdicional.openButton")}
            </Button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-night-line dark:bg-night-card">
          <div className="flex items-center gap-2">
            <ChartColumn className="icon-md text-accent-600" />
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              {t("dashboards.admin.totals.title")}
            </h3>
          </div>
          {/* ¿Qué? grid-cols-3 en vez de un flex con justify-between — Tailwind
              define sus columnas de grid como minmax(0, 1fr), así que cada
              una se reparte exactamente un tercio del ancho SIN importar el
              contenido (a diferencia de flex, donde un item nunca se encoge
              más allá del ancho de su propio contenido por defecto). Antes,
              en pantallas angostas, "Residentes" y "Recicladores" terminaban
              superpuestos porque ninguno de los dos cedía espacio al otro.
              break-words dentro de cada columna deja que la etiqueta pase a
              una segunda línea en vez de desbordarse. */}
          <div className="grid flex-1 grid-cols-3 items-center gap-2">
            <div className="text-center">
              <p className="text-lg font-extrabold text-gray-900 dark:text-white">
                {totales ? totales.residentes : indicadorTotal}
              </p>
              <p className="break-words text-xs text-gray-500 dark:text-gray-400">
                {t("dashboards.admin.usersSection.tabs.residentes")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-lg font-extrabold text-gray-900 dark:text-white">
                {totales ? totales.recicladores : indicadorTotal}
              </p>
              <p className="break-words text-xs text-gray-500 dark:text-gray-400">
                {t("dashboards.admin.usersSection.tabs.recicladores")}
              </p>
            </div>
            <div className="text-center">
              <p className="text-lg font-extrabold text-gray-900 dark:text-white">
                {totales ? totales.administradores : indicadorTotal}
              </p>
              <p className="break-words text-xs text-gray-500 dark:text-gray-400">
                {t("dashboards.admin.totals.administradoresShort")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Usuarios registrados — issue #596: ya no se pliega (era un acordeón siempre abierto) ni
          repite el total (el número ya está en la tarjeta de Totales). Adentro va todo: pestañas,
          buscador, filtros de Localidad/Conjunto, tabla y paginación. */}
      <div className="bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4">
          <Database className="icon-md shrink-0 text-accent-600" />
          <h3 className="truncate text-sm font-bold text-gray-900 dark:text-white">
            {t("dashboards.admin.usersSection.title")}
          </h3>
        </div>

        <div id="usuarios-registrados-body">
          <div className="px-5 py-4 border-t border-b border-gray-100 dark:border-night-line space-y-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-night-line dark:bg-night-inset/60">
                {(
                  [
                    {
                      id: "residentes" as TabUsuarios,
                      label: t("dashboards.admin.usersSection.tabs.residentes"),
                      icon: <ResidenteIcon className="icon-sm" />,
                    },
                    {
                      id: "recicladores" as TabUsuarios,
                      label: t("dashboards.admin.usersSection.tabs.recicladores"),
                      icon: <RecicladorIcon className="icon-sm" />,
                    },
                    {
                      id: "administradores" as TabUsuarios,
                      label: t("dashboards.admin.usersSection.tabs.administradores"),
                      icon: <AdminConjuntoIcon className="icon-sm" />,
                    },
                  ] as const
                ).map(({ id, label, icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => cambiarTab(id)}
                    className={`touch-target-h flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tab === id
                        ? "bg-accent-700 text-white shadow-sm dark:bg-accent-300 dark:text-accent-950 dark:hover:bg-accent-200"
                        : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                    }`}
                  >
                    {icon}
                    {label}
                    {soloInactivos && inactivos && inactivos[id] > 0 && (
                      <span className="rounded-full bg-amber-100 px-1.5 text-[0.6875rem] font-bold text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
                        {inactivos[id]}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="relative">
                <Search className="icon-sm absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
                <input
                  value={searchInput}
                  onChange={(e) => {
                    // ¿Qué? Se cierra la fila al escribir, no dentro del debounce: ese
                    //       temporizador también corre al montar la página y cerraría
                    //       una fila abierta en los primeros 350 ms.
                    cerrarFila();
                    setSearchInput(e.target.value);
                  }}
                  placeholder={t("dashboards.admin.usersSection.searchPlaceholder")}
                  className="focus-ring touch-target-h w-full rounded-lg border border-edge bg-white py-1.5 pl-8 pr-3 text-xs text-gray-700 dark:border-night-edge dark:bg-night-panel dark:text-gray-200 lg:w-48"
                />
              </div>
            </div>

            {/* ¿Qué? Localidad (opcional) + buscador de conjunto + botón "Inactivos". Elegir una
              localidad acota el buscador de conjunto y la tabla; el botón apagado muestra todas
              las cuentas y encendido solo las desactivadas. */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-1.5 sm:w-52">
                <MapIcon className="icon-sm shrink-0 text-accent-600" />
                <select
                  value={localidadId}
                  onChange={(e) => cambiarLocalidad(e.target.value ? Number(e.target.value) : "")}
                  aria-label={t("dashboards.admin.localidadFilter.label")}
                  className="focus-ring touch-target-h w-full min-w-0 cursor-pointer rounded-lg border border-edge bg-white px-2 py-1.5 text-xs text-gray-700 dark:border-night-edge dark:bg-night-panel dark:text-gray-200"
                >
                  <option value="">{t("dashboards.admin.localidadFilter.all")}</option>
                  {localidades.map((l) => (
                    <option key={l.id_localidad} value={l.id_localidad}>
                      {l.nombre_localidad}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5 sm:w-64">
                <Building className="icon-sm shrink-0 text-accent-600" />
                <div className="flex-1 [&_input]:!mt-0 [&_input]:!py-1.5 [&_input]:!text-xs [&_input]:touch-target-h">
                  <ConjuntoCombobox
                    value={conjuntoSeleccionado}
                    onChange={cambiarConjunto}
                    fetchOptions={fetchConjuntos}
                    placeholder={t("dashboards.admin.conjuntoFilter.placeholder")}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={alternarInactivos}
                aria-pressed={soloInactivos}
                className={`touch-target-h flex cursor-pointer items-center gap-1.5 self-start rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  soloInactivos
                    ? "border-red-300 bg-red-50 text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-300"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-night-line dark:bg-night-panel dark:text-gray-300 dark:hover:bg-night-hover"
                }`}
              >
                <UserX className="icon-sm" aria-hidden="true" />
                {t("dashboards.admin.usersSection.inactiveButton", {
                  count: inactivos ? inactivos[tab] : 0,
                })}
              </button>
            </div>
          </div>

          {/* ¿Qué? La tabla y su paginación van dentro de ContenidoRecargable (issue #615): al filtrar o
            cambiar de pestaña conservan las filas atenuadas con una barra de progreso, en vez de
            reemplazarlas por un "Cargando…". Solo la primera carga muestra el "Cargando…" completo. */}
          <ContenidoRecargable cargando={cargando} mensaje={t("dashboards.admin.loadingData")}>
            <div className="@container overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-night-line bg-gray-50 dark:bg-night-inset/60">
                    {tab === "residentes" && (
                      <>
                        {thOrdenable("correo", t("dashboards.admin.residentsTable.headers.email"))}
                        {thOrdenable("nombre", t("dashboards.admin.residentsTable.headers.name"))}
                        {thOrdenable(
                          "conjunto",
                          t("dashboards.admin.residentsTable.headers.conjunto"),
                        )}
                        {thOrdenable("unidad", t("dashboards.admin.residentsTable.headers.unit"))}
                        {thOrdenable("estado", t("dashboards.admin.usersSection.status.header"))}
                        <th className="px-3 py-3">
                          <span className="sr-only">
                            {t("dashboards.admin.usersSection.status.actionsHeader")}
                          </span>
                        </th>
                      </>
                    )}
                    {tab === "recicladores" && (
                      <>
                        {thOrdenable("correo", t("dashboards.admin.recyclersTable.headers.email"))}
                        {thOrdenable(
                          "nombre",
                          t("dashboards.admin.recyclersTable.headers.fullName"),
                        )}
                        {thOrdenable(
                          "asociacion",
                          t("dashboards.admin.recyclersTable.headers.association"),
                        )}
                        {thOrdenable("estado", t("dashboards.admin.usersSection.status.header"))}
                        <th className="px-3 py-3">
                          <span className="sr-only">
                            {t("dashboards.admin.usersSection.status.actionsHeader")}
                          </span>
                        </th>
                      </>
                    )}
                    {tab === "administradores" && (
                      <>
                        {thOrdenable("correo", t("dashboards.admin.adminsTable.headers.email"))}
                        {thOrdenable("nombre", t("dashboards.admin.adminsTable.headers.name"))}
                        {thOrdenable("telefono", t("dashboards.admin.adminsTable.headers.phone"))}
                        {thOrdenable(
                          "conjuntos",
                          t("dashboards.admin.adminsTable.headers.conjuntos"),
                        )}
                        {thOrdenable("estado", t("dashboards.admin.usersSection.status.header"))}
                        <th className="px-3 py-3">
                          <span className="sr-only">
                            {t("dashboards.admin.usersSection.status.actionsHeader")}
                          </span>
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-night-line">
                  {error ? (
                    <tr>
                      <td colSpan={colSpanActivo} className="px-5 py-6">
                        <Alert type="error" message={t("common.loadError")} />
                      </td>
                    </tr>
                  ) : tab === "residentes" ? (
                    residentesData.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-5 py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                        >
                          {soloInactivos
                            ? t("dashboards.admin.usersSection.noInactive")
                            : t("dashboards.admin.residentsTable.empty")}
                        </td>
                      </tr>
                    ) : (
                      residentesData.map((r) => (
                        <Fragment key={r.Correo}>
                          <tr className="hover:bg-gray-50 dark:hover:bg-night-inset/40 transition-colors">
                            <td className="px-5 py-3 text-xs text-gray-600 dark:text-gray-300">
                              {r.Correo}
                            </td>
                            {celdaNombre(`${r.Nombre} ${r.Apellido}`)}
                            <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-300">
                              {r.Conjunto}
                            </td>
                            <td className="px-5 py-3 text-xs text-gray-500 dark:text-gray-400">
                              {t("dashboards.admin.residentsTable.unitFormat", {
                                bloque: r.Bloque,
                                apto: r.Apartamento,
                              })}
                            </td>
                            {celdaBadgeEstado(
                              r.Habilitado,
                              r.Fecha_Desactivacion,
                              r.Motivo_Desactivacion,
                            )}
                            {celdaKebab(r.Correo, `${r.Nombre} ${r.Apellido}`, r.Habilitado)}
                          </tr>
                          {filaDetalle(r.Correo, 6)}
                        </Fragment>
                      ))
                    )
                  ) : tab === "recicladores" ? (
                    recicladoresData.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                        >
                          {soloInactivos
                            ? t("dashboards.admin.usersSection.noInactive")
                            : t("dashboards.admin.recyclersTable.empty")}
                        </td>
                      </tr>
                    ) : (
                      recicladoresData.map((r) => (
                        <Fragment key={r.Correo}>
                          <tr className="hover:bg-gray-50 dark:hover:bg-night-inset/40 transition-colors">
                            <td className="px-5 py-3 text-xs text-gray-600 dark:text-gray-300">
                              {r.Correo}
                            </td>
                            {celdaNombre(r.Nombre_Completo)}
                            <td className="px-5 py-3">
                              <span className="rounded-full bg-accent-50 dark:bg-accent-300/10 px-2.5 py-0.5 text-xs font-semibold text-accent-700 dark:text-accent-400">
                                {r.Asociacion}
                              </span>
                            </td>
                            {celdaBadgeEstado(
                              r.Habilitado,
                              r.Fecha_Desactivacion,
                              r.Motivo_Desactivacion,
                            )}
                            {celdaKebab(r.Correo, r.Nombre_Completo, r.Habilitado)}
                          </tr>
                          {filaDetalle(r.Correo, 5)}
                        </Fragment>
                      ))
                    )
                  ) : administradoresData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-6 text-center text-sm text-gray-500 dark:text-gray-400"
                      >
                        {soloInactivos
                          ? t("dashboards.admin.usersSection.noInactive")
                          : t("dashboards.admin.adminsTable.empty")}
                      </td>
                    </tr>
                  ) : (
                    administradoresData.map((a) => (
                      <Fragment key={a.Correo}>
                        <tr className="hover:bg-gray-50 dark:hover:bg-night-inset/40 transition-colors">
                          <td className="px-5 py-3 text-xs text-gray-600 dark:text-gray-300">
                            {a.Correo}
                          </td>
                          {celdaNombre(`${a.Nombre} ${a.Apellido}`)}
                          <td className="px-5 py-3 text-xs text-gray-500 dark:text-gray-400">
                            {a.Teléfono || "—"}
                          </td>
                          <td className="px-5 py-3 text-sm text-gray-600 dark:text-gray-300">
                            {a.Conjuntos}
                          </td>
                          {celdaBadgeEstado(
                            a.Habilitado,
                            a.Fecha_Desactivacion,
                            a.Motivo_Desactivacion,
                          )}
                          {celdaKebab(a.Correo, `${a.Nombre} ${a.Apellido}`, a.Habilitado)}
                        </tr>
                        {filaDetalle(a.Correo, 6)}
                      </Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Paginación */}
            {!error && total > 0 && (
              <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 dark:border-night-line">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {t("dashboards.admin.usersSection.pagination.showing", {
                    from: desde,
                    to: hasta,
                    total,
                  })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      cerrarFila();
                      setPagina((p) => Math.max(0, p - 1));
                    }}
                    disabled={pagina === 0}
                    className="touch-target flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent dark:text-gray-400 dark:hover:bg-night-hover"
                    aria-label={t("dashboards.admin.usersSection.pagination.prev")}
                    title={t("dashboards.admin.usersSection.pagination.prev")}
                  >
                    <ChevronLeft className="icon-md" />
                  </button>
                  <span className="px-2 text-xs text-gray-500 dark:text-gray-400">
                    {pagina + 1} / {totalPaginas}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      cerrarFila();
                      setPagina((p) => (p + 1 < totalPaginas ? p + 1 : p));
                    }}
                    disabled={pagina + 1 >= totalPaginas}
                    className="touch-target flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent dark:text-gray-400 dark:hover:bg-night-hover"
                    aria-label={t("dashboards.admin.usersSection.pagination.next")}
                    title={t("dashboards.admin.usersSection.pagination.next")}
                  >
                    <ChevronRight className="icon-md" />
                  </button>
                </div>
              </div>
            )}
          </ContenidoRecargable>
        </div>
      </div>

      {mostrarModalInvitar && (
        <Modal
          onClose={() => setMostrarModalInvitar(false)}
          wide
          aria-label={t("invitarAdminConjunto.title")}
        >
          <div className="p-6 sm:p-8">
            <InvitarAdminConjuntoForm />
          </div>
        </Modal>
      )}

      {mostrarModalAsignar && (
        <Modal
          onClose={() => setMostrarModalAsignar(false)}
          wide
          aria-label={t("desvinculacion.asignarAdicional.sectionTitle")}
        >
          <div className="p-6 sm:p-8">
            <AsignarConjuntoAdicionalForm />
          </div>
        </Modal>
      )}

      {confirmando && (
        <ConfirmModal
          icon={confirmando.nuevoEstado ? UserCheck : UserX}
          variant={confirmando.nuevoEstado ? "primary" : "danger"}
          ariaLabel={t("dashboards.admin.usersSection.status.confirmButton")}
          title={
            confirmando.nuevoEstado
              ? t("dashboards.admin.usersSection.status.confirmEnableTitle")
              : t("dashboards.admin.usersSection.status.confirmDisableTitle")
          }
          description={
            confirmando.nuevoEstado
              ? t("dashboards.admin.usersSection.status.confirmEnableBody", {
                  correo: confirmando.correo,
                })
              : t("dashboards.admin.usersSection.status.confirmDisableBody", {
                  correo: confirmando.correo,
                })
          }
          error={errorAccion}
          onDismissError={() => setErrorAccion(null)}
          isConfirming={actualizando}
          confirmLabel={t("dashboards.admin.usersSection.status.confirmButton")}
          onConfirm={ejecutarCambioHabilitado}
          onClose={() => setConfirmando(null)}
        >
          {!confirmando.nuevoEstado && (
            <div>
              <label
                htmlFor="motivo-desactivacion"
                className="flex justify-between text-xs font-medium text-gray-700 dark:text-gray-300"
              >
                {t("dashboards.admin.usersSection.status.reasonLabel")}
                <span className="font-normal text-gray-500 dark:text-gray-400">
                  {motivo.length} / {MOTIVO_MAX_LENGTH}
                </span>
              </label>
              <textarea
                id="motivo-desactivacion"
                value={motivo}
                maxLength={MOTIVO_MAX_LENGTH}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder={t("dashboards.admin.usersSection.status.reasonPlaceholder")}
                rows={3}
                className="focus-ring mt-1.5 w-full rounded-lg border border-edge bg-white p-2.5 text-sm text-gray-900 transition-colors dark:border-night-edge dark:bg-night-field dark:text-white"
              />
            </div>
          )}
        </ConfirmModal>
      )}
    </div>
  );
}
