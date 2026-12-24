import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import * as Clipboard from "expo-clipboard";
import { Check, Copy } from "lucide-react-native";

import { abrirArchivo } from "@/api/abrir-archivo";
import { api } from "@/api/cliente";
import type { components } from "@/api/esquema-api";
import { InfoPlegable } from "@/components/InfoPlegable";
import { ListaPaginada } from "@/components/ListaPaginada";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useLocalidades } from "@/hooks/use-localidades";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";

type Punto = components["schemas"]["PuntoAcopioDirectorioResponse"];
type Pagina = components["schemas"]["PuntoAcopioDirectorioPagina"];

// ¿Qué? Direcciones de consulta de la nota de la fuente. Son las mismas de la web (`DirectorioPage.tsx`).
// ¿Para qué? El RUOR lista las organizaciones de recicladores con su correo; el SUI de la Superservicios, el estado de operación.
const URL_RUOR =
  "https://www.uaesp.gov.co/content/generalidades-del-registro-unico-organizaciones-registradores-segun-tipologia-ruor";
const URL_SUI =
  "https://sui.superservicios.gov.co/Reportes/Filtro?field_sspd_sui_reporte_categoria_value=3&field_sspd_sui_reporte_entidad_value=2";

// ¿Qué? Cuánto se espera después de la última letra escrita antes de buscar en el servidor. Es el mismo valor de la web.
const ESPERA_BUSQUEDA_MS = 350;
const TODAS = "todas";

// ¿Qué? Lista de los puntos de acopio (ECA) con buscador por nombre o dirección, filtro de localidad y scroll infinito.
// ¿Para qué? Es la pestaña «Puntos de acopio» del Directorio del Residente y toda la pantalla «Puntos» del Reciclador. Lo único
//           distinto entre los dos es el texto de «¿Qué es una ECA?» (`rol`).
// ¿Impacto? La búsqueda y el filtro los hace el servidor (`q` y `localidad_id`); cambiar cualquiera reinicia la lista. El filtro
//           empieza en «Todas las localidades» para los dos roles (una ruta del Reciclador puede cruzar localidades). Tocar un punto
//           abre su ficha en pantalla aparte, pasándole los datos en la dirección de la pantalla. El ícono junto a la dirección la
//           copia sin abrir la ficha; va fuera de la zona que se toca para abrirla, para que el lector de pantalla lo alcance.
export function ListaPuntosAcopio({ rol }: { rol: "residente" | "reciclador" }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const router = useRouter();
  const localidades = useLocalidades();
  const [escrita, setEscrita] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [localidad, setLocalidad] = useState(TODAS);
  const [copiado, setCopiado] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    },
    [],
  );

  async function copiarDireccion(punto: Punto) {
    await Clipboard.setStringAsync(punto.direccion);
    setCopiado(punto.id_punto_acopio);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setCopiado(null), 2000);
  }

  // ¿Qué? Espera a que se deje de escribir antes de pedir la búsqueda. Sin esto se pediría una página por cada letra.
  useEffect(() => {
    const id = setTimeout(() => setBusqueda(escrita.trim()), ESPERA_BUSQUEDA_MS);
    return () => clearTimeout(id);
  }, [escrita]);

  async function pedir(limit: number, offset: number) {
    const { data } = await api.get<Pagina>("/api/v1/directorio/puntos-acopio", {
      params: {
        limit,
        offset,
        ...(busqueda ? { q: busqueda } : {}),
        ...(localidad !== TODAS ? { localidad_id: Number(localidad) } : {}),
      },
    });
    return data;
  }

  function abrirFicha(punto: Punto) {
    const params: Record<string, string> = {
      id: punto.id_punto_acopio,
      nombre: punto.nombre,
      direccion: punto.direccion,
      localidad: punto.nombre_localidad,
    };
    if (punto.telefono_contacto) params.telefono = punto.telefono_contacto;
    if (punto.nombre_encargado) params.encargado = punto.nombre_encargado;
    if (punto.url_foto) params.foto = punto.url_foto;
    if (punto.correo_contacto) params.correo = punto.correo_contacto;
    router.push({ pathname: "/punto-acopio", params });
  }

  const opciones = [
    { id: TODAS, nombre: t("directorio.allLocalities") },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];

  const encabezado = (
    <View style={styles.encabezado}>
      <TextInput
        accessibilityLabel={t("directorio.searchPoints")}
        autoCorrect={false}
        onChangeText={setEscrita}
        placeholder={t("directorio.searchPoints")}
        placeholderTextColor={theme.textMuted}
        returnKeyType="search"
        value={escrita}
        style={[
          styles.buscador,
          { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
        ]}
      />
      <View style={styles.selector}>
        <SelectorConjunto
          sinBuscador
          conjuntos={opciones}
          activo={localidad}
          onCambiar={setLocalidad}
          etiqueta={t("directorio.locality")}
          textos={{
            elegir: t("directorio.selector.elegir"),
            buscar: t("directorio.selector.buscar"),
            sinResultados: t("directorio.selector.sinResultados"),
          }}
        />
      </View>
      {/* El lector de pantalla no anuncia solo el cambio de ícono: este texto oculto lo dice. */}
      <Text accessibilityLiveRegion="polite" style={styles.oculto}>
        {copiado ? t("directorio.ficha.addressCopied") : ""}
      </Text>
    </View>
  );

  // La explicación se desplaza con la lista: fija arriba, abierta dejaba ver solo una tarjeta.
  const cabecera = (
    <View style={styles.cabecera}>
      <InfoPlegable titulo={t("directorio.infoPuntos.titulo")}>
        <Text style={{ color: theme.text }}>
          {t(
            rol === "reciclador"
              ? "directorio.infoPuntos.descripcionReciclador"
              : "directorio.infoPuntos.descripcionResidente",
          )}
        </Text>
        <Text style={[styles.nota, { color: theme.textMuted }]}>
          {t("directorio.infoPuntos.nota")}
        </Text>
        <Pressable
          accessibilityRole="link"
          onPress={() => void abrirArchivo(URL_RUOR)}
          style={styles.enlace}
        >
          <Text style={{ color: theme.link, fontWeight: "600" }}>
            {t("directorio.infoPuntos.enlaceRuor")}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => void abrirArchivo(URL_SUI)}
          style={styles.enlace}
        >
          <Text style={{ color: theme.link, fontWeight: "600" }}>
            {t("directorio.infoPuntos.enlaceSui")}
          </Text>
        </Pressable>
      </InfoPlegable>
    </View>
  );

  return (
    <ListaPaginada<Punto>
      directorio
      pedir={pedir}
      clave={`puntos|${busqueda}|${localidad}`}
      keyExtractor={(p) => p.id_punto_acopio}
      encabezado={encabezado}
      cabecera={cabecera}
      vacio={{
        titulo: t("directorio.vacioTitulo"),
        mensaje: t(busqueda ? "directorio.noPointsMatch" : "directorio.emptyPoints"),
      }}
      renderItem={({ item }) => (
        <View style={styles.item}>
          <Tarjeta estilo={styles.tarjeta}>
            <Pressable
              accessibilityLabel={`${item.nombre}. ${item.direccion}. ${item.nombre_localidad}`}
              accessibilityRole="button"
              onPress={() => abrirFicha(item)}
              style={styles.abrir}
            >
              <Text style={[styles.nombre, { color: theme.text }]}>{item.nombre}</Text>
              <Text style={{ color: theme.text }}>{item.direccion}</Text>
              <Text style={[styles.menor, { color: theme.textMuted }]}>
                {item.nombre_localidad}
                {copiado === item.id_punto_acopio ? (
                  <Text style={[styles.copiada, { color: theme.link }]}>
                    {` · ${t("directorio.ficha.addressCopied")}`}
                  </Text>
                ) : null}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel={t("directorio.copyAddressAria", { nombre: item.nombre })}
              accessibilityRole="button"
              onPress={() => void copiarDireccion(item)}
              style={styles.copiar}
            >
              {copiado === item.id_punto_acopio ? (
                <Check size={22} color={theme.link} />
              ) : (
                <Copy size={22} color={theme.link} />
              )}
            </Pressable>
          </Tarjeta>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  encabezado: { gap: 8, paddingTop: 12 },
  cabecera: { paddingTop: 8 },
  selector: { paddingHorizontal: 16 },
  // Esquinas de 12, como el selector de localidad que va justo debajo.
  buscador: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  oculto: { position: "absolute", width: 1, height: 1, opacity: 0 },
  nota: { fontSize: 12 },
  enlace: { minHeight: 44, justifyContent: "center" },
  item: { paddingHorizontal: 16, paddingTop: 8 },
  tarjeta: { padding: 0, gap: 0, flexDirection: "row", alignItems: "center" },
  abrir: { flex: 1, padding: 12, gap: 4, minHeight: 44 },
  copiar: { width: 48, height: 48, marginRight: 4, alignItems: "center", justifyContent: "center" },
  copiada: { fontWeight: "600" },
  nombre: { fontSize: 16, fontWeight: "600" },
  menor: { fontSize: 12 },
});
