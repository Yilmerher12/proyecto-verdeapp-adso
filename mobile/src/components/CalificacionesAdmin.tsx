import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react-native";

import {
  elegirCalificacion,
  pedirCalificaciones,
  type Calificacion,
} from "@/admin-sistema/contenido";
import { domingoDe, hoyBogota, rangoDeMes, sumarDias, sumarMeses } from "@/admin-sistema/periodo";
import { BuscadorDeConjuntos } from "@/components/BuscadorDeConjuntos";
import { Boton } from "@/components/Boton";
import { CampoDeFecha } from "@/components/CampoDeFecha";
import { HojaInferior } from "@/components/HojaInferior";
import { IconoNivel } from "@/components/IconoNivel";
import { ListaPaginada } from "@/components/ListaPaginada";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { lunesDeBogota, type NivelDesempeno } from "@/desempeno/calculos";
import { NIVELES, TONO_SUAVE } from "@/desempeno/niveles";
import { formatearDiaMes, formatearFecha } from "@/fechas/formato";
import { useLocalidades } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";

type Modo = "semana" | "mes" | "rango";
type Orden = "criticas" | "recientes" | "conjunto";

const TODAS = "todas";
const ESPERA_BUSQUEDA_MS = 350;
const INICIO_DE_FECHAS = "2020-01-01";
const NIVELES_EN_ORDEN: NivelDesempeno[] = ["BUENA", "REGULAR", "DEFICIENTE"];

// ¿Qué? Calificaciones por conjunto, con los mismos filtros que la web (RQF-009). En vez de páginas, la lista carga al bajar.
export function CalificacionesAdmin() {
  const theme = useTheme();
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const localidades = useLocalidades();
  const [hoy] = useState(hoyBogota);
  const [semanaActual] = useState(() => lunesDeBogota(Date.now()));

  const [modo, setModo] = useState<Modo>("semana");
  const [semana, setSemana] = useState(semanaActual);
  const [mes, setMes] = useState(hoy.slice(0, 7));
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [escrita, setEscrita] = useState("");
  const [buscar, setBuscar] = useState("");
  const [localidad, setLocalidad] = useState(TODAS);
  const [conjunto, setConjunto] = useState<{ id: string; nombre: string } | null>(null);
  const [buscandoConjunto, setBuscandoConjunto] = useState(false);
  const [verFiltros, setVerFiltros] = useState(false);
  const [nivel, setNivel] = useState<NivelDesempeno | null>(null);
  const [orden, setOrden] = useState<Orden>("criticas");
  const [conteos, setConteos] = useState<Record<NivelDesempeno, number> | null>(null);
  const [avisoUltimaSemana, setAvisoUltimaSemana] = useState(false);
  // ¿Qué? Solo se salta de semana al entrar, nunca cuando la persona ya movió el periodo.
  const tocado = useRef(false);

  useEffect(() => {
    const id = setTimeout(() => setBuscar(escrita.trim()), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [escrita]);

  // ¿Qué? Si la semana en curso no tiene nada, abre en la última con datos (igual que la web).
  useEffect(() => {
    void (async () => {
      const actual = await pedirCalificaciones({
        desde: semanaActual,
        hasta: domingoDe(semanaActual),
        limit: 1,
      });
      if (actual.total > 0) return;
      const ultima = (await pedirCalificaciones({ limit: 1 })).items[0];
      if (!ultima || tocado.current) return;
      const lunes = lunesDeBogota(ultima.created_at);
      if (lunes === semanaActual) return;
      setSemana(lunes);
      setAvisoUltimaSemana(true);
    })().catch(() => {});
  }, [semanaActual]);

  const cambiarPeriodo = () => {
    tocado.current = true;
    setAvisoUltimaSemana(false);
  };

  const rango =
    modo === "semana"
      ? { desde: semana, hasta: domingoDe(semana) }
      : modo === "mes"
        ? rangoDeMes(mes)
        : { desde, hasta };
  const filtros = {
    desde: rango.desde || undefined,
    hasta: rango.hasta || undefined,
    id_localidad: localidad === TODAS ? undefined : Number(localidad),
    id_conjunto: conjunto?.id,
    buscar: buscar || undefined,
    nivel: nivel ?? undefined,
    orden,
  };
  const clave = JSON.stringify(filtros);

  const pedir = async (limit: number, offset: number) => {
    const pagina = await pedirCalificaciones({ ...filtros, limit, offset });
    setConteos(pagina.conteos);
    return { items: pagina.items, total: pagina.total };
  };

  const enCurso = modo === "semana" ? semana >= semanaActual : mes >= hoy.slice(0, 7);
  const mover = (paso: number) => {
    cambiarPeriodo();
    if (modo === "semana") setSemana((s) => sumarDias(s, paso * 7));
    else setMes((m) => sumarMeses(m, paso));
  };
  const corto = (fecha: string) => (fecha ? formatearDiaMes(fecha) : "…");
  const titulo =
    modo === "rango"
      ? desde || hasta
        ? `${corto(desde)} – ${corto(hasta)}`
        : t("calificaciones.rango")
      : modo === "semana"
        ? `${formatearDiaMes(rango.desde)} – ${formatearDiaMes(rango.hasta)}`
        : new Date(`${mes}-15T12:00:00Z`).toLocaleDateString(
            i18n.language.startsWith("en") ? "en-US" : "es-CO",
            { month: "long", year: "numeric", timeZone: "UTC" },
          );
  // ¿Qué? Cuántos filtros de la hoja están cambiados, para el número del botón.
  const activos = [modo !== "semana", localidad !== TODAS, !!conjunto, orden !== "criticas"].filter(
    Boolean,
  ).length;

  const buscador = (
    <View style={styles.fijo}>
      <TextInput
        accessibilityLabel={t("calificaciones.buscar")}
        autoCorrect={false}
        onChangeText={setEscrita}
        placeholder={t("calificaciones.buscar")}
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={escrita}
        style={[
          styles.buscador,
          { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
        ]}
      />
      <Pressable
        accessibilityLabel={t("calificaciones.filtrosActivos", { count: activos })}
        accessibilityRole="button"
        onPress={() => setVerFiltros(true)}
        style={[styles.filtros, { backgroundColor: theme.card }]}
      >
        <SlidersHorizontal size={20} color={theme.text} />
        {activos ? (
          <Text style={[styles.insignia, { backgroundColor: theme.accent, color: theme.onAccent }]}>
            {activos}
          </Text>
        ) : null}
      </Pressable>
    </View>
  );

  const resumen = (
    <Tarjeta estilo={styles.resumen}>
      {modo === "rango" ? (
        <Text style={[styles.periodo, { color: theme.text }]}>{titulo}</Text>
      ) : (
        <View style={styles.navegador}>
          <Pressable
            accessibilityLabel={t("calificaciones.anterior")}
            accessibilityRole="button"
            onPress={() => mover(-1)}
            style={styles.tocable}
          >
            <ChevronLeft size={24} color={theme.text} />
          </Pressable>
          <Text style={[styles.periodo, { color: theme.text }]}>{titulo}</Text>
          <Pressable
            accessibilityLabel={t("calificaciones.siguiente")}
            accessibilityRole="button"
            accessibilityState={{ disabled: enCurso }}
            disabled={enCurso}
            onPress={() => mover(1)}
            style={[styles.tocable, enCurso && styles.apagado]}
          >
            <ChevronRight size={24} color={theme.text} />
          </Pressable>
        </View>
      )}
      <View style={styles.niveles}>
        {NIVELES_EN_ORDEN.map((n) => {
          const elegido = nivel === n;
          const nombre = t(`desempeno.niveles.${n}`);
          const cuantas = conteos?.[n] ?? 0;
          // ¿Qué? Igual que el selector del Reciclador: elegido se pinta del color del nivel; si no, un tono suave.
          const relleno = theme[NIVELES[n].relleno];
          const color = elegido ? theme[NIVELES[n].numero] : theme.text;
          return (
            <Pressable
              key={n}
              accessibilityLabel={`${nombre} ${cuantas}`}
              accessibilityRole="button"
              accessibilityState={{ selected: elegido }}
              onPress={() => setNivel(elegido ? null : n)}
              style={[styles.nivel, { backgroundColor: elegido ? relleno : relleno + TONO_SUAVE }]}
            >
              <IconoNivel nivel={n} tamano={28} variante="linea" color={color} />
              <Text style={[styles.cuantas, { color }]}>{cuantas}</Text>
              <Text style={[styles.menor, { color }]}>{nombre}</Text>
            </Pressable>
          );
        })}
      </View>
      {avisoUltimaSemana ? (
        <View style={styles.ultima}>
          <Text style={[styles.menor, { color: theme.textMuted }]}>
            {t("calificaciones.ultimaSemana")}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              cambiarPeriodo();
              setSemana(semanaActual);
            }}
            style={styles.enlace}
          >
            <Text style={{ color: theme.link, fontWeight: "600" }}>
              {t("calificaciones.verEstaSemana")}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </Tarjeta>
  );

  const etiqueta = [styles.etiqueta, { color: theme.text }];
  const hojaDeFiltros = (
    <HojaInferior
      alCerrar={() => setVerFiltros(false)}
      estiloHoja={styles.hoja}
      visible={verFiltros}
    >
      <ScrollView contentContainerStyle={styles.contenido} style={styles.scroll}>
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t("calificaciones.filtros")}
        </Text>
        <OpcionesDeUna<Modo>
          unaFila
          etiqueta={t("calificaciones.periodo")}
          opciones={(["semana", "mes", "rango"] as const).map((id) => ({
            id,
            texto: t(`calificaciones.${id}`),
          }))}
          valor={modo}
          alElegir={(m) => {
            cambiarPeriodo();
            setModo(m);
          }}
        />
        {modo === "rango" ? (
          <View style={styles.par}>
            <View style={styles.mitad}>
              <CampoDeFecha
                corta
                etiqueta={t("calificaciones.desde")}
                valor={desde}
                alCambiar={setDesde}
                minimo={INICIO_DE_FECHAS}
                maximo={hasta || hoy}
              />
            </View>
            <View style={styles.mitad}>
              <CampoDeFecha
                corta
                etiqueta={t("calificaciones.hasta")}
                valor={hasta}
                alCambiar={setHasta}
                minimo={desde || INICIO_DE_FECHAS}
                maximo={hoy}
              />
            </View>
          </View>
        ) : null}
        <Text style={etiqueta}>{t("calificaciones.localidad")}</Text>
        <SelectorConjunto
          sinBuscador
          etiqueta={t("calificaciones.localidad")}
          conjuntos={[
            { id: TODAS, nombre: t("calificaciones.todasLocalidades") },
            ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
          ]}
          activo={localidad}
          onCambiar={(id) => {
            setLocalidad(id);
            setConjunto(null);
          }}
        />
        <Text style={etiqueta}>{t("calificaciones.conjunto")}</Text>
        <View style={styles.par}>
          <Pressable
            accessibilityLabel={`${t("calificaciones.conjunto")}: ${conjunto?.nombre ?? t("calificaciones.todosConjuntos")}`}
            accessibilityRole="button"
            onPress={() => setBuscandoConjunto(true)}
            style={[
              styles.selector,
              { backgroundColor: theme.field, borderColor: theme.borderControl },
            ]}
          >
            <Text numberOfLines={1} style={{ color: theme.text, flex: 1 }}>
              {conjunto?.nombre ?? t("calificaciones.todosConjuntos")}
            </Text>
            <ChevronDown size={18} color={theme.textMuted} />
          </Pressable>
          {conjunto ? (
            <Pressable
              accessibilityLabel={t("calificaciones.quitarConjunto")}
              accessibilityRole="button"
              onPress={() => setConjunto(null)}
              style={styles.tocable}
            >
              <X size={20} color={theme.text} />
            </Pressable>
          ) : null}
        </View>
        <Text style={etiqueta}>{t("calificaciones.orden")}</Text>
        <SelectorConjunto
          sinBuscador
          etiqueta={t("calificaciones.orden")}
          conjuntos={(["criticas", "recientes", "conjunto"] as const).map((id) => ({
            id,
            nombre: t(`calificaciones.ordenes.${id}`),
          }))}
          activo={orden}
          onCambiar={(id) => setOrden(id as Orden)}
        />
        <Boton
          alPresionar={() => setVerFiltros(false)}
          etiqueta={t("calificaciones.verResultados")}
        />
      </ScrollView>
      <BuscadorDeConjuntos
        alAceptar={([elegido]) =>
          setConjunto({ id: elegido.id_conjunto_residencial, nombre: elegido.nombre_conjunto })
        }
        alCerrar={() => setBuscandoConjunto(false)}
        localidadId={localidad === TODAS ? null : Number(localidad)}
        visible={buscandoConjunto}
      />
    </HojaInferior>
  );

  return (
    <>
      <ListaPaginada<Calificacion>
        agrupada
        // ¿Qué? El buscador queda fijo arriba: dentro de la lista perdería el teclado cada vez que recarga.
        encabezado={buscador}
        cabecera={<View style={styles.cabecera}>{resumen}</View>}
        clave={clave}
        pedir={pedir}
        keyExtractor={(a) => a.id_auditoria}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              elegirCalificacion(item);
              router.push("/admin-sistema/calificacion");
            }}
            style={styles.fila}
          >
            <IconoNivel nivel={item.nivel_desempeno} tamano={32} />
            <View
              accessible
              accessibilityLabel={`${item.nombre_conjunto}, ${t(`desempeno.niveles.${item.nivel_desempeno}`)}`}
              style={styles.textos}
            >
              <Text style={[styles.fuerte, { color: theme.text }]}>{item.nombre_conjunto}</Text>
              <Text style={[styles.menor, { color: theme.textMuted }]}>
                {item.tema_educativo} · {formatearFecha(item.created_at)}
              </Text>
            </View>
            <ChevronRight size={18} color={theme.textMuted} />
          </Pressable>
        )}
        vacio={{
          titulo: t("calificaciones.vacioTitulo"),
          mensaje: t("calificaciones.vacioMensaje"),
        }}
      />
      {hojaDeFiltros}
    </>
  );
}

const styles = StyleSheet.create({
  fijo: {
    flexDirection: "row",
    gap: Espacios.s,
    paddingHorizontal: Espacios.l,
    paddingTop: Espacios.m,
  },
  buscador: { flex: 1, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 48 },
  filtros: {
    flexDirection: "row",
    gap: Espacios.xs,
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: Espacios.m,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radios.pildora,
  },
  insignia: {
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 6,
    borderRadius: Radios.pildora,
    overflow: "hidden",
  },
  cabecera: { paddingHorizontal: Espacios.l, paddingTop: Espacios.m },
  resumen: { padding: Espacios.m },
  navegador: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  periodo: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  tocable: {
    minWidth: Medidas.alturaTactil,
    minHeight: Medidas.alturaTactil,
    alignItems: "center",
    justifyContent: "center",
  },
  apagado: { opacity: 0.3 },
  niveles: { flexDirection: "row", gap: Espacios.s },
  nivel: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    paddingVertical: Espacios.s,
    borderRadius: 12,
  },
  cuantas: { fontSize: 20, fontWeight: "700" },
  ultima: { alignItems: "center" },
  enlace: { minHeight: Medidas.alturaTactil, justifyContent: "center" },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl },
  scroll: { flexShrink: 1 },
  contenido: { gap: Espacios.s },
  titulo: { fontSize: 18, fontWeight: "700" },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  par: { flexDirection: "row", alignItems: "center", gap: Espacios.s },
  mitad: { flex: 1 },
  selector: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.s,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    padding: Espacios.m,
  },
  textos: { flex: 1, gap: 2 },
  fuerte: { fontSize: 15, fontWeight: "700" },
  menor: { fontSize: 13, textAlign: "left" },
});
