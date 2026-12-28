import { useState, useEffect, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  KeyRound,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  X,
  BookOpen,
  MapPinned,
  Warehouse,
  Megaphone,
  Newspaper,
  User,
  ClipboardList,
  ChartColumn,
  Inbox,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { usePolling } from "@/hooks/usePolling";
import { useSolicitudesPendientes } from "@/hooks/useSolicitudesPendientes";
import * as authApi from "@/api/auth";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { RoleId, type PerfilResponse } from "@/types/auth";
import api from "@/api/axios";
import { enlaceAdjuntoSeguro } from "@/lib/enlaceSeguro";
import { ROLE_THEME } from "@/config/roleTheme";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { onCualquierCambioDeNotificaciones } from "@/lib/notificationEvents";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { onFotoPerfilActualizada } from "@/lib/profileEvents";
import { borrarSesionActiva } from "@/lib/sesionActiva";
import { limpiarAvisosCerrados } from "@/hooks/useAvisoCerradoEnSesion";
import type { components } from "@/types/esquemaApi";

interface AppShellProps {
  children: ReactNode;
}

// El sidebar usa el mismo par de colores (blanco / verde oscuro) para los 4
// roles — antes cada rol tenía un color de fondo totalmente distinto y se
// sentían como 4 apps separadas. Lo único que cambia por rol viene de
// ROLE_THEME (fe/src/config/roleTheme.ts): el ícono, el color del ítem activo
// del menú, y la marca de agua del banner de bienvenida de cada dashboard.
// El verde oscuro de modo oscuro es el mismo que ya usamos en el landing page.

// ¿Qué? true si la pantalla es de celular (menos de 640 px).
// ¿Para qué? Decidir si el menú arranca colapsado y si se cierra al navegar.
// ¿Impacto? `matchMedia` no existe en algunos entornos de prueba: sin él se
//           asume escritorio (menú abierto), el comportamiento de siempre.
function esCelular() {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia &&
    window.matchMedia("(max-width: 639px)").matches
  );
}

export function AppShell({ children }: AppShellProps) {
  // ¿Qué? En celular (menos de 640 px, el breakpoint `sm`) el menú arranca
  //       colapsado: solo la franja del logo y el botón de menú.
  // ¿Para qué? Abierto ocupaba entre el 65% y el 75% del alto de la pantalla y
  //           empujaba el contenido hacia abajo (en el Reciclador empezaba en
  //           y=600 de 812) (issue #454).
  // ¿Impacto? En tableta y escritorio sigue abierto, como antes.
  const [collapsed, setCollapsed] = useState(() => esCelular());
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  // ¿Qué? true mientras se avisa al servidor que cierre la sesión (issue #458).
  // ¿Para qué? Con mala conexión esa petición puede tardar hasta 10 s y el botón
  //           "Sí, cerrar sesión" no mostraba nada ni impedía tocarlo dos veces.
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [noLeidas, setNoLeidas] = useState(0);
  const [fotoPerfilUrl, setFotoPerfilUrl] = useState<string | null>(null);
  // ¿Qué? La ruta guardada (/uploads/perfiles/...) ya completa y revisada.
  // ¿Para qué? Issue #400: si no es un enlace seguro (null), se muestra la
  //           inicial del nombre en vez de una imagen rota.
  const urlFotoPerfilSegura = enlaceAdjuntoSeguro(fotoPerfilUrl);
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { t } = useTranslation();

  // ¿Qué? En celular, el menú se cierra al cambiar de página.
  // ¿Para qué? Antes, tocar una opción dejaba el menú abierto encima del
  //           contenido y había que cerrarlo a mano en cada página.
  // ¿Impacto? En escritorio no hace nada: ahí el usuario decide si lo deja
  //           abierto o colapsado. Se ajusta el estado durante el render
  //           (patrón de React para "reaccionar a un cambio") y no en un
  //           useEffect, que dibujaría primero el menú abierto un instante.
  const [rutaVista, setRutaVista] = useState(pathname);
  if (rutaVista !== pathname) {
    setRutaVista(pathname);
    if (esCelular()) setCollapsed(true);
  }

  const handleLogout = async () => {
    // ¿Qué? Antes esto llamaba a logout() (que además de borrar el token
    //       actualiza el estado de React con setUser(null)) y LUEGO mandaba
    //       la recarga completa hacia "/". Ese setUser(null) hacía que React
    //       volviera a dibujar la pantalla actual (todavía montada sobre una
    //       ruta protegida) ANTES de que la recarga real terminara — y como
    //       ProtectedRoute ve la sesión ya vacía, redirigía un instante a
    //       "/login" (visible como un parpadeo) antes de que la recarga
    //       hacia el landing reemplazara todo.
    // ¿Para qué? Como la página completa se va a recargar de inmediato, no
    //           hace falta tocar el estado de React para nada — solo hay que
    //           borrar lo mismo que borra clearAuth() (la marca de sesión y el scroll).
    // ¿Impacto? Sin ningún cambio de estado de React de por medio, no hay
    //           ningún re-render que alcance a mostrar "/login" de paso.

    // ¿Qué? HU-008/RQF-007 (RN-001): antes de borrar la sesión del
    //       navegador, se le avisa al servidor que revoque los tokens de
    //       verdad. RNF-001.9: ambos tokens viajan solos en las cookies
    //       httpOnly — ya no hace falta leer ni mandar nada a mano.
    // ¿Para qué? Sin esto, "cerrar sesión" solo borraba la sesión de ESTE
    //           navegador — el mismo access/refresh token, si alguien los
    //           hubiera copiado antes, seguía funcionando contra el backend
    //           hasta que expiraran solos (15 min / 7 días).
    // ¿Impacto? Se envuelve en try/catch a propósito: si el servidor no
    //           responde (sin red, caído), el usuario igual debe poder
    //           salir de su sesión en este navegador — no tiene sentido
    //           bloquear el logout local por un problema de red.
    setCerrandoSesion(true);
    try {
      await authApi.logoutUser();
    } catch {
      // Falla silenciosa a propósito — ver comentario de arriba.
    }

    borrarSesionActiva();
    // ¿Qué? Olvida los avisos que el usuario cerró con la X (ECA, directorio, etc.).
    // ¿Para qué? Aquí no se llama a clearAuth() (ver comentario de arriba), que es quien los borraba:
    //           el aviso de la ECA quedaba cerrado para la siguiente cuenta que iniciara sesión en el mismo navegador.
    // ¿Impacto? En cada inicio de sesión los avisos vuelven a aparecer.
    limpiarAvisosCerrados();
    sessionStorage.removeItem("landing-scroll-y");
    window.location.href = "/";
  };

  // Polling de notificaciones no leídas cada 20s
  const fetchCount = () => {
    api
      .get<components["schemas"]["ContadorNoLeidasResponse"]>(
        "/api/v1/notificaciones/no-leidas-count",
      )
      .then((r) => setNoLeidas(r.data.count ?? 0))
      .catch(() => {});
  };
  // ¿Qué? Además del polling, escucha el evento que disparan los
  //       dashboards al marcar notificaciones como leídas.
  // ¿Para qué? Para que el número baje al instante en vez de esperar
  //           hasta 20s al siguiente ciclo de polling.
  usePolling(fetchCount, { enabled: !!user, onExternalTrigger: onCualquierCambioDeNotificaciones });

  // ¿Qué? Trae la foto de perfil para el círculo de esta tarjeta lateral.
  // ¿Para qué? Este círculo lee su nombre/rol del token de sesión (JWT,
  //           `user` de arriba), pero el JWT no lleva la foto — se pide
  //           aparte a /users/me, igual que ya hace ProfilePage. Sin el
  //           evento de abajo, subir una foto nueva ahí solo se vería
  //           reflejado aquí después de recargar la página.
  useEffect(() => {
    if (!user) return;
    const cargarFotoPerfil = () => {
      api
        .get<Pick<PerfilResponse, "foto_perfil_url">>("/api/v1/users/me")
        .then((r) => setFotoPerfilUrl(r.data.foto_perfil_url ?? null))
        .catch(() => {});
    };
    cargarFotoPerfil();
    const unsubscribe = onFotoPerfilActualizada(cargarFotoPerfil);
    return unsubscribe;
  }, [user]);

  // ¿Qué? Issue #223 (f3 del diagnóstico) — antes esto era "user as any" y
  //       leía cada dato de 2-3 formas distintas (role_id O id_rol;
  //       correo_electronico O email O sub), restos de una versión vieja
  //       del tipo de usuario que ya no existe. UserResponse (types/auth.ts)
  //       ya es el único tipo real, con un solo nombre correcto por campo —
  //       usarlo directo permite que TypeScript avise si algún campo deja
  //       de existir, en vez de fallar en silencio en tiempo de ejecución.
  const roleId = user?.role_id ?? RoleId.RESIDENTE;
  const roleMeta = ROLE_THEME[roleId] ?? ROLE_THEME[RoleId.RESIDENTE];

  // ¿Qué? Cuántas solicitudes tiene pendientes el Administrador del Sistema (contador de "Solicitudes").
  // ¿Para qué? Issue #596: la bandeja salió del panel principal a su propia página; el contador del menú
  //           es la señal de que hay algo por atender desde cualquier pantalla.
  // ¿Impacto? Solo pide datos si el rol es Administrador del Sistema (enabled).
  const solicitudesPendientes = useSolicitudesPendientes(!!user && roleId === RoleId.ADMIN_SISTEMA);

  // ¿Qué? ROLE_THEME (fe/src/config/roleTheme.ts) es un objeto de configuración
  //       plano, no un componente — no puede llamar a useTranslation() por su
  //       cuenta. Por eso la etiqueta traducida del rol se resuelve aquí, en
  //       vez de leer roleMeta.label directamente (que sigue en español fijo,
  //       usado como fallback si el rol no está mapeado).
  const ROLE_LABEL_KEY: Record<RoleId, string> = {
    [RoleId.ADMIN_SISTEMA]: "roles.adminSistema",
    [RoleId.RESIDENTE]: "roles.residente",
    [RoleId.RECICLADOR]: "roles.reciclador",
    [RoleId.ADMIN_CONJUNTO]: "roles.adminConjunto",
  };
  const roleLabel = t(ROLE_LABEL_KEY[roleId] ?? ROLE_LABEL_KEY[RoleId.RESIDENTE]);

  const rawEmail = user?.email || "usuario@verdeapp.com";
  const fallbackName = rawEmail.split("@")[0].toUpperCase();
  const displayName =
    user?.first_name && user.first_name !== "Usuario"
      ? `${user.first_name} ${user.last_name || ""}`.toUpperCase()
      : fallbackName;

  // ¿Qué? Cada opción lleva un "group" (principal/comunidad/recursos/cuenta)
  //       para que la barra lateral las muestre separadas visualmente, en
  //       vez de una sola lista corrida.
  // ¿Para qué? Con 4-6 opciones seguidas costaba más escanear cuál era
  //           cuál — agrupar por lo que la opción REALMENTE es (contenido
  //           de comunidad, recursos de consulta, cuenta propia) ayuda a
  //           ubicarse más rápido, sin agregar ninguna opción nueva.
  // ¿Impacto? "principal" nunca lleva encabezado (es un ancla, no una
  //           categoría). También aloja "Puntos de Acopio" (Admin del Sistema
  //           y Reciclador): es un lugar físico de uso operativo, no un
  //           recurso de consulta, así que va suelto bajo "Panel Principal".
  //           Los otros 3 grupos sí llevan encabezado, y solo se muestran si
  //           el rol tiene al menos una opción en ese grupo (ver
  //           GRUPOS_NAV más abajo).
  type GrupoNav = "principal" | "comunidad" | "recursos" | "cuenta";
  // ¿Qué? `badge` es un contador opcional que se muestra a la derecha de la opción (solo "Solicitudes").
  type ItemNav = {
    icon: LucideIcon;
    label: string;
    href: string;
    enabled: boolean;
    group: GrupoNav;
    badge?: number;
  };

  const getNavItemsByRole = (): ItemNav[] => {
    const commonStart = [
      {
        icon: LayoutDashboard,
        label: t("appShell.nav.panelPrincipal"),
        href: roleMeta.dashboardHref,
        enabled: true,
        group: "principal" as GrupoNav,
      },
    ];

    const commonEnd = [
      {
        icon: KeyRound,
        label: t("appShell.nav.seguridad"),
        href: "/change-password",
        enabled: true,
        group: "cuenta" as GrupoNav,
      },
    ];

    if (roleId === RoleId.ADMIN_SISTEMA) {
      return [
        ...commonStart,
        {
          icon: Inbox,
          label: t("appShell.nav.solicitudes"),
          href: "/admin/solicitudes",
          enabled: true,
          group: "principal" as GrupoNav,
          badge: solicitudesPendientes.total ?? 0,
        },
        {
          icon: Newspaper,
          label: t("appShell.nav.crearNovedades"),
          href: "/admin/novedades",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: BookOpen,
          label: t("appShell.nav.contenidoEducativo"),
          href: "/admin/contenido-educativo",
          enabled: true,
          group: "recursos" as GrupoNav,
        },
        {
          icon: ClipboardList,
          label: t("appShell.nav.calificaciones"),
          href: "/admin/calificaciones",
          enabled: true,
          group: "recursos" as GrupoNav,
        },
        {
          icon: Warehouse,
          label: t("appShell.nav.puntosAcopio"),
          href: "/admin/puntos-acopio",
          enabled: true,
          group: "principal" as GrupoNav,
        },
        ...commonEnd,
      ];
    }

    if (roleId === RoleId.RECICLADOR) {
      return [
        ...commonStart,
        {
          icon: Megaphone,
          label: t("appShell.nav.comunicados"),
          href: "/comunicados",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: Newspaper,
          label: t("appShell.nav.novedades"),
          href: "/novedades",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: Warehouse,
          label: t("appShell.nav.puntosAcopio"),
          href: "/puntos-acopio",
          enabled: true,
          group: "principal" as GrupoNav,
        },
        {
          icon: User,
          label: t("appShell.nav.miPerfil"),
          href: "/profile",
          enabled: true,
          group: "cuenta" as GrupoNav,
        },
        ...commonEnd,
      ];
    }

    if (roleId === RoleId.ADMIN_CONJUNTO) {
      return [
        ...commonStart,
        {
          icon: Megaphone,
          label: t("appShell.nav.gestionarComunicados"),
          href: "/admin-conjunto/comunicados",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: ClipboardList,
          label: t("appShell.nav.agenda"),
          href: "/admin-conjunto/agenda",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: ChartColumn,
          label: t("appShell.nav.desempeno"),
          href: "/admin-conjunto/desempeno",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: Newspaper,
          label: t("appShell.nav.novedades"),
          href: "/novedades",
          enabled: true,
          group: "comunidad" as GrupoNav,
        },
        {
          icon: User,
          label: t("appShell.nav.miPerfil"),
          href: "/profile",
          enabled: true,
          group: "cuenta" as GrupoNav,
        },
        ...commonEnd,
      ];
    }

    return [
      ...commonStart,
      {
        icon: Megaphone,
        label: t("appShell.nav.comunicados"),
        href: "/comunicados",
        enabled: true,
        group: "comunidad" as GrupoNav,
      },
      {
        icon: Newspaper,
        label: t("appShell.nav.novedades"),
        href: "/novedades",
        enabled: true,
        group: "comunidad" as GrupoNav,
      },
      {
        icon: BookOpen,
        label: t("appShell.nav.aprenderGuias"),
        href: "/catalogo-educativo",
        enabled: true,
        group: "recursos" as GrupoNav,
      },
      {
        icon: MapPinned,
        label: t("appShell.nav.directorioGeneral"),
        href: "/directorio",
        enabled: true,
        group: "recursos" as GrupoNav,
      },
      {
        icon: User,
        label: t("appShell.nav.miPerfil"),
        href: "/profile",
        enabled: true,
        group: "cuenta" as GrupoNav,
      },
      ...commonEnd,
    ];
  };

  const navItems = getNavItemsByRole();

  const GRUPOS_NAV: { id: GrupoNav; labelKey: string | null }[] = [
    { id: "principal", labelKey: null },
    // ¿Qué? "comunidad" ya no lleva encabezado: sus opciones (Comunicados, Agenda,
    //       Soporte técnico) se entienden solas y el rótulo "Comunidad" no aportaba.
    { id: "comunidad", labelKey: null },
    { id: "recursos", labelKey: "appShell.nav.groupRecursos" },
    { id: "cuenta", labelKey: "appShell.nav.groupCuenta" },
  ];

  return (
    // ¿Qué? w-full en el contenedor raíz + min-w-0 en cada nivel flex hijo.
    // ¿Para qué? La barra de scroll horizontal del sidebar venía de que algún
    //           hijo flex (el <nav>, un <li>, o el badge "Pronto") no se
    //           encogía por debajo de su ancho de contenido natural — el
    //           comportamiento DEFAULT de flexbox es min-width:auto, que
    //           respeta el ancho del contenido aunque el padre sea más angosto.
    //           overflow-x-hidden en el padre NO arregla esto: solo oculta
    //           visualmente el desborde sin quitar la causa, y en navegadores/
    //           casos distintos puede igual disparar la barra. La solución
    //           correcta es forzar min-w-0 en cada contenedor flex de la cadena.
    <div className="flex h-screen w-full overflow-hidden bg-gray-50 dark:bg-night-base flex-col sm:flex-row">
      {/* ¿Qué? bg-accent-900 (antes un verde fijo #052e16, más oscuro).
          ¿Para qué? Se reportó que la barra lateral se veía "muy oscura"
          — accent-900 es un paso más claro dentro de la misma escala de
          verde de marca, y de paso queda enganchado al token accent-*
          en vez de un hex suelto (restricciones.md: accent-* es el único
          acento permitido en componentes reutilizables).
          ¿Impacto? Sigue siendo claramente más oscuro que el contenido
          (bg-gray-200/dark:bg-night-page) y que las tarjetas
          (bg-white/dark:bg-night-card) — no se pierde la jerarquía
          visual entre barra lateral y contenido. */}
      <aside
        className={`
          flex min-w-0 shrink-0 flex-col border-r border-white/10 dark:border-night-line
          bg-accent-900 dark:bg-night-base
          transition-[width] duration-200 ease-in-out text-accent-50
          overflow-hidden
          ${collapsed ? "sm:w-16 h-16 sm:h-screen" : "sm:w-64 h-auto sm:h-screen"}
        `}
      >
        {/* Identidad de marca — la barra lateral ahora es siempre verde de
            marca (en claro y oscuro), así que el logo siempre es la versión
            blanca — la de color quedaba pensada para un fondo claro que ya
            no existe aquí. */}
        <div
          className={`flex min-w-0 shrink-0 items-center justify-between border-b border-white/10 h-16 px-5 ${
            collapsed ? "sm:justify-center sm:px-3" : ""
          }`}
        >
          {/* Barra superior del sidebar: solo el símbolo, sin el nombre
              (con el nombre al lado se sentía recargado). */}
          <BrandLogo variant="mark" tone="light" className={collapsed ? "h-8" : "h-9"} />

          {/* ¿Qué? Botón para colapsar/expandir la barra lateral, visible
              solo en celular (el de más abajo, "Alternador de ancho", es
              solo para escritorio).
              ¿Para qué? En celular no existía NINGÚN botón para cerrar la
              barra — el de escritorio está oculto ahí (hidden sm:flex), así
              que la barra siempre se veía desplegada al 100%, empujando todo
              el contenido hacia abajo sin forma de navegar cómodo.
              ¿Impacto? Reutiliza el mismo estado "collapsed": en celular,
              colapsado = la barra se encoge a solo esta franja del logo
              (ya que el resto de bloques usan "hidden sm:block" cuando
              collapsed es true), dejando ver el contenido de inmediato. */}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-accent-100/70 transition-colors hover:bg-white/10 hover:text-white sm:hidden"
            aria-label={collapsed ? t("appShell.expandirMenu") : t("appShell.colapsarMenu")}
            title={collapsed ? t("appShell.expandirMenu") : t("appShell.colapsarMenu")}
          >
            {collapsed ? <Menu className="icon-lg" /> : <X className="icon-lg" />}
          </button>
        </div>

        {/* Tarjeta de perfil */}
        {!collapsed && user && (
          <div className="min-w-0 px-5 py-5 border-b border-white/10">
            <div className="flex min-w-0 items-center gap-3">
              {urlFotoPerfilSegura ? (
                <img
                  src={urlFotoPerfilSegura}
                  alt={displayName}
                  className="h-10 w-10 shrink-0 rounded-full object-cover select-none"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white font-bold text-sm select-none">
                  {displayName.charAt(0)}
                </div>
              )}
              <div className="min-w-0 flex-1 overflow-hidden">
                {/* ¿Qué? El nombre puede ocupar hasta 2 líneas (antes truncate).
                    ¿Para qué? "ADMINISTRADOR DEL SISTEMA" se cortaba con "…"
                              aunque el menú tiene alto de sobra (issue #454).
                    ¿Impacto? Con más de 2 líneas sí se corta, y title muestra
                             el nombre completo al pasar el mouse. */}
                <p
                  className="line-clamp-2 break-words text-sm font-bold leading-snug text-white"
                  title={displayName}
                >
                  {displayName}
                </p>
                <span
                  className={`flex min-w-0 items-center gap-1.5 text-xs font-medium mt-0.5 ${roleMeta.sidebarAccentText}`}
                >
                  <roleMeta.Icon className="icon-sm shrink-0" />
                  <span className="truncate">{roleLabel}</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Navegación */}
        <nav
          className={`min-w-0 flex-1 overflow-y-auto overflow-x-hidden py-3 ${collapsed ? "hidden sm:block" : "block"}`}
          aria-label={t("appShell.ariaLabel")}
        >
          {GRUPOS_NAV.map(({ id: grupoId, labelKey }) => {
            const itemsDelGrupo = navItems.filter((item) => item.group === grupoId);
            if (itemsDelGrupo.length === 0) return null;

            return (
              <div key={grupoId} className="min-w-0 px-3 py-1.5">
                {/* ¿Qué? Encabezado de grupo — nunca se muestra para
                    "principal" (labelKey null) ni con la barra colapsada
                    (no hay espacio para texto ahí).
                    ¿Impacto? aria-hidden porque es puramente visual — los
                    NavLink siguen siendo el único contenido que un lector
                    de pantalla necesita anunciar, ya con su propio texto. */}
                {labelKey && !collapsed && (
                  <p
                    aria-hidden="true"
                    className="mb-1 truncate px-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-accent-100/50"
                  >
                    {t(labelKey)}
                  </p>
                )}
                <ul className="min-w-0 space-y-0.5">
                  {itemsDelGrupo.map(({ icon: Icon, label, href, enabled, badge }, idx) => {
                    if (enabled && href) {
                      return (
                        <li key={idx} className="min-w-0">
                          <NavLink
                            to={href}
                            className={({ isActive }) =>
                              `flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors
                              ${collapsed ? "justify-center" : ""}
                              ${
                                isActive
                                  ? roleMeta.sidebarActiveNav
                                  : "text-accent-50/80 hover:bg-white/10 hover:text-white"
                              }`
                            }
                          >
                            {/* Animación al pasar el mouse: comunicados "suena", novedades
                                crece, el resto se redibuja (ver index.css). */}
                            <span className="relative shrink-0">
                              <Icon className={"icon-lg shrink-0 icon-draw"} />
                              {/* ¿Qué? Con el menú colapsado no cabe el número: un punto sobre el ícono. */}
                              {collapsed && !!badge && (
                                <span
                                  aria-hidden="true"
                                  className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400"
                                />
                              )}
                            </span>
                            {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
                            {!collapsed && !!badge && (
                              <span className="ml-auto shrink-0 rounded-full bg-amber-400 px-2 py-0.5 text-[0.6875rem] font-bold text-amber-950">
                                {badge}
                              </span>
                            )}
                          </NavLink>
                        </li>
                      );
                    }

                    return (
                      <li key={idx} className="min-w-0">
                        <div
                          className={`
                            flex min-w-0 cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5
                            text-sm font-medium text-accent-100/40
                            ${collapsed ? "justify-center" : ""}
                          `}
                        >
                          <Icon className="icon-lg shrink-0" />
                          {!collapsed && (
                            <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                              <span className="min-w-0 truncate">{label}</span>
                              <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wider text-accent-100/70">
                                {t("appShell.proximamente")}
                              </span>
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Footer — cerrar sesión */}
        <div
          className={`min-w-0 border-t border-white/10 px-3 py-3 ${collapsed ? "hidden sm:block" : "block"}`}
        >
          <button
            type="button"
            onClick={() => setShowLogoutConfirm(true)}
            className={`
              flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium
              text-accent-50/70 transition-colors hover:bg-red-900/30 hover:text-red-200
              ${collapsed ? "justify-center" : ""}
            `}
          >
            <LogOut className="icon-lg shrink-0" />
            {!collapsed && <span className="truncate">{t("appShell.cerrarSesion")}</span>}
          </button>
        </div>

        {/* ¿Qué? Issue #9 (hallazgo M1 de la auditoría) — este diálogo
            estaba escrito a mano en vez de usar ConfirmModal, el componente
            que se creó justo para reemplazar copias como esta (issue #224). */}
        {showLogoutConfirm && (
          <ConfirmModal
            icon={LogOut}
            variant="danger"
            ariaLabel={t("appShell.confirmarLogout.titulo")}
            title={t("appShell.confirmarLogout.titulo")}
            description={t("appShell.confirmarLogout.mensaje")}
            confirmLabel={t("appShell.confirmarLogout.confirmar")}
            onConfirm={handleLogout}
            isConfirming={cerrandoSesion}
            onClose={() => setShowLogoutConfirm(false)}
          />
        )}

        {/* Alternador de ancho (solo desktop) */}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="hidden sm:flex h-9 w-full shrink-0 cursor-pointer items-center justify-center border-t border-white/10
            text-accent-100/50 hover:bg-white/5 hover:text-white transition-colors"
          aria-label={collapsed ? t("appShell.expandirMenu") : t("appShell.colapsarMenu")}
          title={collapsed ? t("appShell.expandirMenu") : t("appShell.colapsarMenu")}
        >
          {collapsed ? <ChevronsRight className="icon-md" /> : <ChevronsLeft className="icon-md" />}
        </button>
      </aside>

      {/* Área de contenido */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-end gap-3 border-b border-gray-200 bg-white px-6 dark:border-night-line dark:bg-night-page">
          {/* ¿Qué? Campana de notificaciones: abre un menú con la lista (issue #516). Antes
                    llevaba al panel principal, donde estaban mezcladas con otros bloques. */}
          <NotificationBell
            noLeidas={noLeidas}
            dashboardHref={roleMeta.dashboardHref}
            rolId={roleId}
          />
          <LanguageSwitcher />
          <ThemeToggle />
        </header>

        {/* ¿Qué? Fondo del área de contenido: color sólido, sin imagen.
            ¿Para qué? Antes tenía una foto de hojas con una capa semitransparente
            encima; no combinaba con la paleta nueva y se pidió quitarla.
            ¿Impacto? Contraste tarjeta/fondo depende solo de los dos colores
            sólidos (claro: gray-200, oscuro: night-page). */}
        <main className="relative flex-1 overflow-y-auto bg-gray-200 [scrollbar-gutter:stable] dark:bg-night-page">
          {/* ¿Qué? 16 px de margen lateral en celular (24 px desde `sm`).
              ¿Para qué? Con 24 px del contenedor + 24 px de la página, las
                        tarjetas ocupaban solo el 74% del ancho de un celular
                        de 375 px (issue #454). Las páginas con su propio
                        `p-6` usan `px-0 sm:px-6` para no sumarlos.
              ¿Impacto? Tableta y escritorio quedan igual que antes. */}
          <div className="relative z-10 mx-auto max-w-7xl px-4 pb-6 sm:px-6">
            {/* ¿Qué? ErrorBoundary solo alrededor de la página, no del sidebar.
                ¿Para qué? Si una página falla al dibujarse, el menú lateral
                           sigue funcionando para ir a otra (issue #378).
                ¿Impacto? key={pathname} en el div crea un ErrorBoundary nuevo al
                          cambiar de ruta, así el error se limpia solo al navegar
                          con el menú — sin key, la pantalla de error se quedaría
                          pegada en todas las páginas siguientes. El mismo key
                          repite el desvanecimiento estándar en cada página nueva
                          (issue #643). */}
            <div key={pathname} className="animate-fade-in">
              <ErrorBoundary>{children}</ErrorBoundary>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
