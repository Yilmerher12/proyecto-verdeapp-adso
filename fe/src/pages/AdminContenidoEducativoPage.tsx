import { ANCHO_PAGINA } from "@/config/anchoPagina";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpen, ChevronDown, Eye, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { CategoriaModal } from "@/components/educativo/CategoriaModal";
import { PortadaCategoria } from "@/components/educativo/PortadaCategoria";
import { eliminarCategoria, listarCategorias, type Categoria } from "@/lib/categoriasApi";
import { MenuAcciones } from "@/components/ui/MenuAcciones";
import { EmptyState } from "@/components/ui/EmptyState";
import { Esqueleto } from "@/components/ui/Esqueleto";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Alert } from "@/components/ui/Alert";
import { Pestanas } from "@/components/ui/Pestanas";
import { PanelPestana } from "@/components/ui/PanelPestana";
import { listarBusquedas } from "@/lib/busquedasApi";
import { BusquedasSinResultado } from "@/components/educativo/BusquedasSinResultado";
import { formatearFechaCreacion } from "@/lib/dateFormat";
import {
  eliminarContenido,
  listarContenido,
  listarEnvios,
  type ContenidoEducativo,
  type EnvioContenido,
} from "@/lib/contenidoEducativoApi";
import { listarAuditoriasAdmin, type AuditoriaAdmin } from "@/lib/auditoriaConjuntoApi";
import { EnviarAConjuntosModal } from "@/components/educativo/EnviarAConjuntosModal";
import { ModuloEducativoModal } from "@/components/educativo/ModuloEducativoModal";
import { combinarConEnvios, destinatariosAutoDe } from "@/lib/destinatariosModulo";
import { Button } from "@/components/ui/Button";

const LIMITE_AUDITORIAS_RECIENTES = 100;

export function AdminContenidoEducativoPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const p = "adminContenidoEducativo";
  const [pestana, setPestana] = useState<"modulos" | "busquedas">("modulos");
  const [pendientes, setPendientes] = useState(0);

  // ---------- Catálogo (módulos) ----------
  const [contenido, setContenido] = useState<ContenidoEducativo[]>([]);
  const [cargandoContenido, setCargandoContenido] = useState(true);
  const [errorContenido, setErrorContenido] = useState(false);
  const [buscarMod, setBuscarMod] = useState("");
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  // ¿Qué? La categoría abierta (todas entran plegadas). Solo una a la vez, para que la página no crezca sin fin.
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  // ¿Qué? "nueva" o la categoría que se edita en CategoriaModal.
  const [categoriaEnModal, setCategoriaEnModal] = useState<Categoria | "nueva" | null>(null);
  const [categoriaAEliminar, setCategoriaAEliminar] = useState<Categoria | null>(null);

  const cargarContenido = () => {
    if (!user) return;
    setCargandoContenido(true);
    setErrorContenido(false);
    Promise.all([listarContenido(), listarCategorias()])
      .then(([modulos, cats]) => {
        setContenido(modulos);
        setCategorias(cats);
      })
      .catch(() => setErrorContenido(true))
      .finally(() => setCargandoContenido(false));
  };
  useEffect(cargarContenido, [user]);

  // ---------- Auditorías recientes (cruce "recomendado a", todos los módulos) ----------
  // ¿Para qué? El número en la pestaña avisa que hay búsquedas por revisar sin tener que entrar.
  useEffect(() => {
    if (!user) return;
    listarBusquedas(1, 0)
      .then((pagina) => setPendientes(pagina.total))
      .catch(() => {});
  }, [user]);

  const [auditoriasRecientes, setAuditoriasRecientes] = useState<AuditoriaAdmin[]>([]);
  useEffect(() => {
    if (!user) return;
    listarAuditoriasAdmin({ limit: LIMITE_AUDITORIAS_RECIENTES })
      .then((res) => setAuditoriasRecientes(res.items))
      .catch(() => {});
  }, [user]);

  // ---------- Módulo abierto (modal de ver) y su envío a conjuntos ----------
  // ¿Qué? Los envíos manuales de cada módulo que ya se pidieron, por id. La lista los usa para el chip
  //       "Recomendado a N conjuntos" y el modal de ver para su pestaña; se actualizan al abrir un módulo y al enviar.
  // ¿Para qué? Issue #619: que enviar a conjuntos cambie el chip de la lista sin recargar la página.
  // ¿Qué? Desde "Calificaciones" se llega con el módulo recomendado en el estado de la ruta.
  const location = useLocation();
  const [moduloAbierto, setModuloAbierto] = useState<string | null>(
    (location.state as { modulo?: string } | null)?.modulo ?? null,
  );
  const [enviosPorModulo, setEnviosPorModulo] = useState<Record<string, EnvioContenido[]>>({});
  const [cargandoEnvios, setCargandoEnvios] = useState(false);
  const [aEnviar, setAEnviar] = useState<ContenidoEducativo | null>(null);

  const moduloAbiertoObj = moduloAbierto
    ? contenido.find((m) => m.id_contenido === moduloAbierto)
    : undefined;

  const cargarEnvios = (idContenido: string) => {
    setCargandoEnvios(true);
    listarEnvios(idContenido)
      .then((envios) => setEnviosPorModulo((previos) => ({ ...previos, [idContenido]: envios })))
      .catch(() => {})
      .finally(() => setCargandoEnvios(false));
  };

  useEffect(() => {
    if (moduloAbierto) cargarEnvios(moduloAbierto);
  }, [moduloAbierto]);

  const destinatariosDe = (modulo: ContenidoEducativo) =>
    combinarConEnvios(
      destinatariosAutoDe(modulo, auditoriasRecientes),
      enviosPorModulo[modulo.id_contenido] ?? [],
    );

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const [aEliminar, setAEliminar] = useState<ContenidoEducativo | null>(null);
  // ¿Qué? true mientras corre la acción de la confirmación (issue #458).
  // ¿Para qué? Antes no pasaba nada visible mientras tardaba y se podía confirmar dos veces.
  const [eliminando, setEliminando] = useState(false);
  const confirmarEliminar = async () => {
    if (!user || !aEliminar) return;
    setEliminando(true);
    try {
      await eliminarContenido(aEliminar.id_contenido);
      setAEliminar(null);
      if (moduloAbierto === aEliminar.id_contenido) setModuloAbierto(null);
      cargarContenido();
    } catch {
      setErrorMsg(t(`${p}.deleteError`));
    } finally {
      setEliminando(false);
    }
  };

  const confirmarEliminarCategoria = async () => {
    if (!categoriaAEliminar) return;
    setEliminando(true);
    try {
      await eliminarCategoria(categoriaAEliminar.id_categoria);
      cargarContenido();
    } catch {
      setErrorMsg(t(`${p}.categories.deleteError`));
    } finally {
      setCategoriaAEliminar(null);
      setEliminando(false);
    }
  };

  const alternar = (id: string) => setAbiertaId((previa) => (previa === id ? null : id));

  // ¿Qué? Al buscar solo quedan las categorías con módulos que coinciden, y se abren solas.
  const busqueda = buscarMod.trim().toLowerCase();
  const grupos = categorias
    .map((categoria) => ({
      categoria,
      modulos: contenido.filter(
        (m) =>
          m.id_categoria === categoria.id_categoria &&
          m.titulo_tema.toLowerCase().includes(busqueda),
      ),
    }))
    .filter((g) => !busqueda || g.modulos.length > 0);

  const filaModulo = (item: ContenidoEducativo) => {
    const nRecomendados = destinatariosDe(item).length;
    return (
      // ¿Qué? Pulsar la fila sirve para VER (issue #619); las demás acciones están en el menú de tres puntos.
      <div
        key={item.id_contenido}
        onClick={() => setModuloAbierto(item.id_contenido)}
        className="flex cursor-pointer items-center justify-between gap-3 border-t border-gray-100 py-3 pl-4 pr-3 transition-colors hover:bg-gray-50 dark:border-night-line dark:hover:bg-night-inset/40"
      >
        <button
          type="button"
          className="focus-ring min-w-0 flex-1 cursor-pointer rounded-lg text-left"
        >
          <span className="line-clamp-2 text-sm font-bold text-gray-900 dark:text-white">
            {item.titulo_tema}
          </span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">
            {formatearFechaCreacion(item.fecha_publicacion)}
            {!item.tiene_quiz && <span> · {t(`${p}.modules.noQuiz`)}</span>}
            {nRecomendados > 0 && (
              <span> · {t(`${p}.modules.recommendedTo`, { count: nRecomendados })}</span>
            )}
          </span>
        </button>
        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
          <MenuAcciones
            ariaLabel={t(`${p}.modules.actionsFor`, { titulo: item.titulo_tema })}
            grupos={[
              [
                {
                  id: "ver",
                  label: t(`${p}.modules.view`),
                  icon: Eye,
                  onSelect: () => setModuloAbierto(item.id_contenido),
                },
                {
                  id: "enviar",
                  label: t(`${p}.send.menuItem`),
                  icon: Send,
                  onSelect: () => setAEnviar(item),
                },
                {
                  id: "editar",
                  label: t("common.edit"),
                  icon: Pencil,
                  onSelect: () =>
                    navigate(`/admin/contenido-educativo/${item.id_contenido}/editar`),
                },
              ],
              [
                {
                  id: "eliminar",
                  label: t(`${p}.deleteConfirm.action`),
                  icon: Trash2,
                  peligrosa: true,
                  onSelect: () => setAEliminar(item),
                },
              ],
            ]}
          />
        </div>
      </div>
    );
  };

  return (
    <div className={`${ANCHO_PAGINA.lectura} space-y-6 pt-6`}>
      <div className="flex items-center gap-4 bg-white dark:bg-night-card rounded-2xl border border-gray-100 dark:border-night-line p-6 shadow-sm">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-100 dark:bg-accent-300/10">
          <BookOpen className="icon-xl text-accent-700 dark:text-accent-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t(`${p}.title`)}</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{t(`${p}.subtitle`)}</p>
        </div>
      </div>

      {errorMsg && <Alert type="error" message={errorMsg} onClose={() => setErrorMsg(null)} />}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-night-line dark:bg-night-card">
        <Pestanas
          className="px-5"
          variante="subrayadas"
          ariaLabel={t(`${p}.searches.tabsLabel`)}
          idBase="contenido-tab"
          idPanel="contenido-panel"
          activa={pestana}
          onCambiar={setPestana}
          pestanas={[
            { id: "modulos", etiqueta: t(`${p}.searches.modulesTab`) },
            {
              id: "busquedas",
              etiqueta: `${t(`${p}.searches.tab`)}${pendientes ? ` (${pendientes})` : ""}`,
            },
          ]}
        />
        <PanelPestana
          id="contenido-panel"
          labelledBy={`contenido-tab-${pestana}`}
          claveActiva={pestana}
        >
          {pestana === "busquedas" ? (
            <BusquedasSinResultado modulos={contenido} onTotal={setPendientes} />
          ) : (
            <div>
              <div className="flex flex-wrap items-center gap-3 px-5 py-4">
                <input
                  value={buscarMod}
                  onChange={(e) => setBuscarMod(e.target.value)}
                  placeholder={t(`${p}.categories.search`)}
                  aria-label={t(`${p}.categories.search`)}
                  className="focus-ring touch-target-h grow-[999] basis-56 rounded-lg border border-edge bg-white px-3 py-1.5 text-xs text-gray-700 dark:border-night-edge dark:bg-night-panel dark:text-gray-200"
                />
                {/* ¿Qué? Si caben, buscador y botones van en una línea y el buscador toma el espacio libre; si no,
              los botones bajan y se reparten la línea. Depende del ancho de la tarjeta, no del de la pantalla. */}
                <div className="flex grow flex-wrap gap-2 [&>button]:grow">
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => setCategoriaEnModal("nueva")}
                  >
                    <Plus className="icon-sm" aria-hidden="true" />
                    {t(`${p}.categories.new`)}
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    type="button"
                    onClick={() => navigate("/admin/contenido-educativo/nuevo")}
                    disabled={categorias.length === 0}
                  >
                    <Plus className="icon-sm" aria-hidden="true" />
                    {t(`${p}.newModule`)}
                  </Button>
                </div>
              </div>

              {cargandoContenido && <Esqueleto mensaje={t("common.loading")} variante="filas" />}
              {!cargandoContenido && errorContenido && (
                <div className="px-5 py-6">
                  <Alert type="error" message={t("catalogoEducativo.loadError")} />
                </div>
              )}
              {!cargandoContenido && !errorContenido && categorias.length === 0 && (
                <div className="px-5 py-6">
                  <EmptyState icon={BookOpen} message={t(`${p}.emptyState`)} />
                </div>
              )}
              {!cargandoContenido && categorias.length > 0 && grupos.length === 0 && (
                <p className="px-5 pb-5 text-sm text-gray-500 dark:text-gray-400">
                  {t(`${p}.categories.noMatch`)}
                </p>
              )}

              {grupos.map(({ categoria, modulos }) => {
                const abierta = Boolean(busqueda) || abiertaId === categoria.id_categoria;
                return (
                  <section
                    key={categoria.id_categoria}
                    className="border-t border-gray-100 dark:border-night-line"
                  >
                    <div className="flex items-center gap-2 px-5 py-3">
                      <button
                        type="button"
                        aria-expanded={abierta}
                        onClick={() => alternar(categoria.id_categoria)}
                        className="focus-ring flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left"
                      >
                        <span
                          className="h-16 w-24 shrink-0 overflow-hidden rounded-lg sm:h-24 sm:w-36"
                          aria-hidden="true"
                        >
                          <PortadaCategoria url={categoria.url_portada} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold text-gray-900 dark:text-white">
                            {categoria.nombre}
                          </span>
                          <span className="block text-xs text-gray-500 dark:text-gray-400">
                            {t(`${p}.categories.modules`, { count: categoria.total_modulos })} ·{" "}
                            {categoria.frase}
                          </span>
                        </span>
                        <ChevronDown
                          className={`icon-md shrink-0 text-gray-500 transition-transform dark:text-gray-400 ${abierta ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      <MenuAcciones
                        ariaLabel={t(`${p}.categories.actionsFor`, { nombre: categoria.nombre })}
                        grupos={[
                          [
                            {
                              id: "editar",
                              label: t(`${p}.categories.edit`),
                              icon: Pencil,
                              onSelect: () => setCategoriaEnModal(categoria),
                            },
                          ],
                          [
                            {
                              id: "eliminar",
                              label: t(
                                `${p}.categories.${categoria.puede_eliminarse ? "delete" : "cannotDelete"}`,
                              ),
                              icon: Trash2,
                              peligrosa: true,
                              deshabilitada: !categoria.puede_eliminarse,
                              onSelect: () => setCategoriaAEliminar(categoria),
                            },
                          ],
                        ]}
                      />
                    </div>
                    {/* ¿Qué? Se despliega animando la fila de la rejilla de 0 a su alto. `inert` y `invisible` sacan lo
                  plegado del teclado y del lector de pantalla. */}
                    <div
                      className={`grid transition-[grid-template-rows,visibility] duration-200 motion-reduce:transition-none ${
                        abierta ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
                      }`}
                      inert={!abierta}
                    >
                      <div className="overflow-hidden">
                        {modulos.map(filaModulo)}
                        {modulos.length === 0 && (
                          <p className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500 dark:border-night-line dark:text-gray-400">
                            {t(`${p}.categories.empty`)}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </PanelPestana>
      </div>

      {categoriaEnModal && (
        <CategoriaModal
          categoria={categoriaEnModal === "nueva" ? undefined : categoriaEnModal}
          categorias={categorias}
          onGuardada={cargarContenido}
          onClose={() => setCategoriaEnModal(null)}
        />
      )}

      {categoriaAEliminar && (
        <ConfirmModal
          icon={Trash2}
          variant="danger"
          ariaLabel={t(`${p}.categories.delete`)}
          title={t(`${p}.categories.deleteTitle`, { nombre: categoriaAEliminar.nombre })}
          description={t(`${p}.categories.deleteWarning`)}
          confirmLabel={t(`${p}.categories.deleteConfirm`)}
          onConfirm={confirmarEliminarCategoria}
          isConfirming={eliminando}
          onClose={() => setCategoriaAEliminar(null)}
        />
      )}

      {/* ---------- Ver un módulo (vista previa + recomendado a) ---------- */}
      {moduloAbiertoObj && (
        <ModuloEducativoModal
          modulo={moduloAbiertoObj}
          destinatarios={destinatariosDe(moduloAbiertoObj)}
          cargandoEnvios={cargandoEnvios}
          onClose={() => setModuloAbierto(null)}
        />
      )}

      {aEnviar && (
        <EnviarAConjuntosModal
          modulo={aEnviar}
          onEnviado={() => cargarEnvios(aEnviar.id_contenido)}
          onClose={() => setAEnviar(null)}
        />
      )}

      {/* ---------- Formulario crear/editar, con vista previa en vivo ---------- */}

      {aEliminar && (
        <ConfirmModal
          icon={Trash2}
          variant="danger"
          layer={moduloAbierto ? "stacked" : "base"}
          ariaLabel={t(`${p}.modal.deleteAriaLabel`)}
          title={t(`${p}.deleteConfirm.title`, { titulo: aEliminar.titulo_tema })}
          description={t(`${p}.deleteConfirm.warning`)}
          confirmLabel={t(`${p}.deleteConfirm.confirm`)}
          onConfirm={confirmarEliminar}
          isConfirming={eliminando}
          onClose={() => setAEliminar(null)}
        />
      )}
    </div>
  );
}
