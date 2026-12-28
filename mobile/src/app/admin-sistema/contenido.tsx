import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import Animated, { FadeIn } from "react-native-reanimated";
import { Image } from "expo-image";
import {
  ChevronDown,
  ChevronUp,
  EllipsisVertical,
  Pencil,
  Recycle,
  Trash2,
} from "lucide-react-native";

import {
  eliminarCategoria,
  pedirCategorias,
  pedirModulos,
  type Categoria,
  type Modulo,
} from "@/admin-sistema/contenido";
import { urlDeArchivo } from "@/api/archivos";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { AvisoExito } from "@/components/AvisoExito";
import { Boton } from "@/components/Boton";
import { CalificacionesAdmin } from "@/components/CalificacionesAdmin";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { HojaCategoria } from "@/components/HojaCategoria";
import { HojaInferior } from "@/components/HojaInferior";
import { Pantalla } from "@/components/Pantalla";
import { ContenidoDePestana, Pestanas } from "@/components/Pestanas";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { Tiempos } from "@/constants/animaciones";
import { Espacios, Medidas, Radios } from "@/constants/theme";
import { formatearFecha } from "@/fechas/formato";
import { useReducirMovimiento } from "@/hooks/use-reducir-movimiento";
import { useTheme } from "@/hooks/use-theme";

function Modulos() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const sinMovimiento = useReducirMovimiento();
  const { pedirConfirmacion, ventana } = useConfirmar();
  const [datos, setDatos] = useState<{ categorias: Categoria[]; modulos: Modulo[] } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [fallo, setFallo] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [abiertaId, setAbiertaId] = useState<string | null>(null);
  const [menu, setMenu] = useState<Categoria | null>(null);
  // `null` cerrada; `{ categoria: null }` crear.
  const [hoja, setHoja] = useState<{ categoria: Categoria | null } | null>(null);

  const cargar = useCallback(async () => {
    try {
      const [categorias, modulos] = await Promise.all([pedirCategorias(), pedirModulos()]);
      setDatos({ categorias, modulos });
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar]),
  );

  function eliminar(categoria: Categoria) {
    setMenu(null);
    pedirConfirmacion({
      titulo: t("contenidoAdmin.eliminarTitulo", { nombre: categoria.nombre }),
      mensaje: t("contenidoAdmin.eliminarMensaje"),
      confirmar: t("contenidoAdmin.eliminarSi"),
      color: "rojo",
      alConfirmar: async () => {
        setFallo(null);
        try {
          await eliminarCategoria(categoria.id_categoria);
          setAviso(t("contenidoAdmin.eliminada"));
          await cargar();
        } catch (e) {
          setFallo(mensajeDeError(e, t("common.actionError"), t));
        }
      },
    });
  }

  function editar(categoria: Categoria) {
    setMenu(null);
    // ¿Impacto? iOS no abre una hoja mientras otra se está cerrando.
    setTimeout(() => setHoja({ categoria }), Tiempos.hoja + 50);
  }

  const texto = busqueda.trim().toLowerCase();
  const grupos = (datos?.categorias ?? [])
    .map((categoria) => ({
      categoria,
      modulos: datos!.modulos.filter(
        (m) =>
          m.id_categoria === categoria.id_categoria && m.titulo_tema.toLowerCase().includes(texto),
      ),
    }))
    .filter((g) => !texto || g.modulos.length > 0);

  return (
    <>
      {!datos ? (
        error ? (
          <EstadoDeError error={error} alReintentar={() => void cargar()} />
        ) : (
          <EsqueletoLista forma="fila" />
        )
      ) : (
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <TextInput
            accessibilityLabel={t("contenidoAdmin.buscar")}
            autoCorrect={false}
            onChangeText={setBusqueda}
            placeholder={t("contenidoAdmin.buscar")}
            placeholderTextColor={theme.textMuted}
            value={busqueda}
            style={[
              styles.buscador,
              { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
            ]}
          />
          <Boton
            alPresionar={() => setHoja({ categoria: null })}
            etiqueta={`+ ${t("contenidoAdmin.nueva")}`}
          />
          {aviso ? <AvisoExito texto={aviso} /> : null}
          {fallo ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {fallo}
            </Text>
          ) : null}
          {grupos.length === 0 ? (
            <EstadoVacio
              titulo={t("contenidoAdmin.vacioTitulo")}
              mensaje={t(texto ? "contenidoAdmin.sinResultados" : "contenidoAdmin.vacioMensaje")}
            />
          ) : null}
          {grupos.map(({ categoria, modulos }) => {
            const abierta = !!texto || abiertaId === categoria.id_categoria;
            const portada = urlDeArchivo(categoria.url_portada);
            const Flecha = abierta ? ChevronUp : ChevronDown;
            return (
              <Tarjeta key={categoria.id_categoria} estilo={styles.tarjeta}>
                <View style={styles.cabecera}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: abierta }}
                    onPress={() => setAbiertaId(abierta ? null : categoria.id_categoria)}
                    style={styles.titular}
                  >
                    {portada ? (
                      <Image contentFit="cover" source={{ uri: portada }} style={styles.portada} />
                    ) : (
                      <View
                        style={[styles.portada, styles.generica, { backgroundColor: theme.inset }]}
                      >
                        <Recycle size={28} color={theme.accent} />
                      </View>
                    )}
                    <View style={styles.textos}>
                      <Text style={[styles.nombre, { color: theme.text }]}>{categoria.nombre}</Text>
                      <Text style={[styles.menor, { color: theme.textMuted }]}>
                        {t("contenidoAdmin.modulos", { count: categoria.total_modulos })}
                      </Text>
                    </View>
                    <Flecha size={20} color={theme.textMuted} />
                  </Pressable>
                  <Pressable
                    accessibilityLabel={t("contenidoAdmin.acciones", { nombre: categoria.nombre })}
                    accessibilityRole="button"
                    onPress={() => setMenu(categoria)}
                    style={styles.tocable}
                  >
                    <EllipsisVertical size={20} color={theme.textMuted} />
                  </Pressable>
                </View>
                {abierta ? (
                  <Animated.View
                    entering={sinMovimiento ? undefined : FadeIn.duration(Tiempos.tarjeta)}
                  >
                    {modulos.map((modulo) => (
                      <Pressable
                        accessibilityRole="button"
                        key={modulo.id_contenido}
                        onPress={() =>
                          router.push({
                            pathname: "/admin-sistema/modulo",
                            params: { id: modulo.id_contenido },
                          })
                        }
                        style={[styles.modulo, { borderTopColor: theme.border }]}
                      >
                        <Text style={[styles.nombre, { color: theme.text }]}>
                          {modulo.titulo_tema}
                        </Text>
                        <Text style={[styles.menor, { color: theme.textMuted }]}>
                          {formatearFecha(modulo.fecha_publicacion)}
                        </Text>
                      </Pressable>
                    ))}
                    {modulos.length === 0 ? (
                      <Text
                        style={[
                          styles.modulo,
                          styles.menor,
                          { borderTopColor: theme.border, color: theme.textMuted },
                        ]}
                      >
                        {t("contenidoAdmin.sinModulos")}
                      </Text>
                    ) : null}
                  </Animated.View>
                ) : null}
              </Tarjeta>
            );
          })}
        </ScrollView>
      )}

      <HojaInferior alCerrar={() => setMenu(null)} estiloHoja={styles.hoja} visible={!!menu}>
        <Text accessibilityRole="header" style={[styles.nombre, { color: theme.text }]}>
          {menu?.nombre}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => menu && editar(menu)}
          style={styles.opcion}
        >
          <Pencil size={20} color={theme.text} />
          <Text style={{ color: theme.text, fontSize: 16 }}>{t("contenidoAdmin.editar")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !menu?.puede_eliminarse }}
          disabled={!menu?.puede_eliminarse}
          onPress={() => menu && eliminar(menu)}
          style={[styles.opcion, !menu?.puede_eliminarse && styles.apagada]}
        >
          <Trash2 size={20} color={theme.error} />
          <Text style={{ color: theme.error, fontSize: 16, flex: 1 }}>
            {t(menu?.puede_eliminarse ? "contenidoAdmin.eliminar" : "contenidoAdmin.enUso")}
          </Text>
        </Pressable>
      </HojaInferior>
      {hoja && datos ? (
        <HojaCategoria
          categoria={hoja.categoria}
          categorias={datos.categorias}
          alCerrar={() => setHoja(null)}
          alGuardada={(mensaje) => {
            setHoja(null);
            setAviso(mensaje);
            void cargar();
          }}
        />
      ) : null}
      {ventana}
    </>
  );
}

export default function Contenido() {
  const { t } = useTranslation();
  const [pestana, setPestana] = useState<"modulos" | "calificaciones">("modulos");

  return (
    <Pantalla>
      <Pestanas
        bajoElTitulo
        activa={pestana}
        alElegir={setPestana}
        pestanas={(["modulos", "calificaciones"] as const).map((id) => ({
          id,
          texto: t(`contenidoAdmin.pestanas.${id}`),
        }))}
      />
      <ContenidoDePestana clave={pestana}>
        {pestana === "modulos" ? <Modulos /> : <CalificacionesAdmin />}
      </ContenidoDePestana>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  contenido: { padding: Espacios.l, gap: Espacios.m },
  buscador: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 48 },
  tarjeta: { padding: 0, gap: 0, overflow: "hidden" },
  cabecera: { flexDirection: "row", alignItems: "center" },
  titular: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Espacios.m,
    padding: Espacios.m,
  },
  portada: { width: 88, height: 56, borderRadius: Radios.tarjeta / 2 },
  generica: { alignItems: "center", justifyContent: "center" },
  textos: { flex: 1, gap: 2 },
  nombre: { fontSize: 15, fontWeight: "700" },
  menor: { fontSize: 13 },
  tocable: {
    minWidth: Medidas.alturaTactil,
    minHeight: Medidas.alturaTactil,
    alignItems: "center",
    justifyContent: "center",
  },
  modulo: {
    minHeight: Medidas.alturaTactil,
    justifyContent: "center",
    padding: Espacios.m,
    borderTopWidth: Medidas.lineaFina,
  },
  hoja: { paddingHorizontal: Espacios.l, paddingBottom: Espacios.xl, gap: Espacios.s },
  opcion: { flexDirection: "row", alignItems: "center", gap: Espacios.m, minHeight: 52 },
  apagada: { opacity: 0.5 },
});
