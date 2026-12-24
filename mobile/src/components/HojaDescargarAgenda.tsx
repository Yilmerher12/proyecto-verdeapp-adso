import { useEffect, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { archivoDelHistorial, contarHistorial, type ConteoDescarga } from "@/agenda/api";
import {
  hoyEnBogota,
  rangoDelPeriodo,
  rangoPersonalizadoValido,
  type EstadoDescarga,
  type FormatoDescarga,
  type PeriodoDescarga,
  type RangoFechas,
} from "@/agenda/reglas";
import { BotonDescargar } from "@/components/BotonDescargar";
import { CampoDeFecha } from "@/components/CampoDeFecha";
import { HojaInferior } from "@/components/HojaInferior";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Espera, desde el último cambio de filtro, antes de contar los temas (la web usa 400 ms).
const ESPERA_CONTEO_MS = 400;
const PRIMERA_FECHA = "2020-01-01";

type Resultado = { clave: string; conteo: ConteoDescarga | null };

// ¿Qué? La hoja «Descargar agenda»: sube desde abajo con el formato (PDF o CSV), el período, qué temas incluir, cuántos saldrían y el
//       botón que baja el archivo y abre el menú de compartir.
// ¿Para qué? Es la hoja de la sección 5 del prototipo y la ventana «Descargar agenda» de la web. Contar antes evita bajar un archivo
//           vacío o uno que pasa del máximo de 500 temas.
// ¿Impacto? Cada cambio de filtro vuelve a contar (después de 400 ms) y la respuesta de un filtro anterior se descarta. «Descargar» se
//           apaga mientras cuenta, si no hay temas, si pasan del máximo o si el rango personalizado no sirve. El contenido solo existe
//           mientras la hoja está abierta, así que cada apertura empieza limpia. Los temas incluidos arrancan en la pestaña que se veía.
export function HojaDescargarAgenda({
  abierta,
  alCerrar,
  idConjunto,
  nombreConjunto,
  estadoInicial,
}: {
  abierta: boolean;
  alCerrar: () => void;
  idConjunto: string;
  nombreConjunto: string;
  estadoInicial: EstadoDescarga;
}) {
  return (
    <HojaInferior alCerrar={alCerrar} estiloHoja={styles.hoja} visible={abierta}>
      <ContenidoDeLaHoja
        estadoInicial={estadoInicial}
        idConjunto={idConjunto}
        nombreConjunto={nombreConjunto}
      />
    </HojaInferior>
  );
}

function ContenidoDeLaHoja({
  idConjunto,
  nombreConjunto,
  estadoInicial,
}: {
  idConjunto: string;
  nombreConjunto: string;
  estadoInicial: EstadoDescarga;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "agenda.download";
  const [formato, setFormato] = useState<FormatoDescarga>("pdf");
  const [periodo, setPeriodo] = useState<PeriodoDescarga>("TODO");
  const [estado, setEstado] = useState<EstadoDescarga>(estadoInicial);
  const [personalizado, setPersonalizado] = useState<RangoFechas>({ desde: "", hasta: "" });
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [descargado, setDescargado] = useState(false);

  const rango = rangoDelPeriodo(periodo, personalizado);
  const hayRangoCompleto =
    periodo !== "PERSONALIZADO" || (!!personalizado.desde && !!personalizado.hasta);
  const rangoOk = periodo !== "PERSONALIZADO" || rangoPersonalizadoValido(personalizado);
  const clave = `${idConjunto}|${estado}|${rango.desde}|${rango.hasta}`;
  const filtro = { estado, desde: rango.desde, hasta: rango.hasta };

  useEffect(() => {
    if (!rangoOk) return;
    let vigente = true;
    const temporizador = setTimeout(() => {
      contarHistorial(idConjunto, { estado, desde: rango.desde, hasta: rango.hasta })
        .then((conteo) => vigente && setResultado({ clave, conteo }))
        .catch(() => vigente && setResultado({ clave, conteo: null }));
    }, ESPERA_CONTEO_MS);
    return () => {
      vigente = false;
      clearTimeout(temporizador);
    };
  }, [clave, rangoOk, idConjunto, estado, rango.desde, rango.hasta]);

  const contando = rangoOk && resultado?.clave !== clave;
  const conteo = rangoOk && resultado?.clave === clave ? resultado.conteo : null;
  const falloConteo = rangoOk && resultado?.clave === clave && resultado.conteo === null;
  const pasaDelMaximo = !!conteo && conteo.total > conteo.maximo;
  const puedeDescargar = !!conteo && conteo.total > 0 && !pasaDelMaximo;

  // ¿Qué? Cualquier cambio de filtro quita el «Archivo descargado.» de la bajada anterior.
  const cambiar =
    <T,>(poner: (valor: T) => void) =>
    (valor: T) => {
      setDescargado(false);
      poner(valor);
    };

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
          {t(`${k}.title`)}
        </Text>
        <Text style={{ color: theme.textMuted }}>
          {t(`${k}.description`, { conjunto: nombreConjunto })}
        </Text>

        <OpcionesDeUna
          conTitulo
          unaFila
          alElegir={cambiar(setFormato)}
          etiqueta={t(`${k}.formatLabel`)}
          opciones={[
            { id: "pdf", texto: t(`${k}.formatPdf`) },
            { id: "csv", texto: t(`${k}.formatCsv`) },
          ]}
          valor={formato}
        />
        <View style={styles.campo}>
          <Text style={[styles.etiqueta, { color: theme.text }]}>{t(`${k}.periodLabel`)}</Text>
          <SelectorConjunto
            sinBuscador
            activo={periodo}
            conjuntos={[
              { id: "TODO", nombre: t(`${k}.periodAll`) },
              { id: "ESTE_MES", nombre: t(`${k}.periodThisMonth`) },
              { id: "MES_PASADO", nombre: t(`${k}.periodLastMonth`) },
              { id: "PERSONALIZADO", nombre: t(`${k}.periodCustom`) },
            ]}
            etiqueta={t(`${k}.periodLabel`)}
            onCambiar={(id) => cambiar(setPeriodo)(id as PeriodoDescarga)}
            textos={{
              elegir: t(`${k}.periodChoose`),
              buscar: t("selectorConjunto.buscar"),
              sinResultados: t("selectorConjunto.sinResultados"),
            }}
          />
        </View>
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.dateRuleHint`)}</Text>
        {periodo === "PERSONALIZADO" ? (
          <View style={styles.fechas}>
            <View style={styles.filaFechas}>
              <View style={styles.fecha}>
                <CampoDeFecha
                  corta
                  alCambiar={cambiar((desde: string) => setPersonalizado((p) => ({ ...p, desde })))}
                  etiqueta={t(`${k}.fromLabel`)}
                  maximo={hoyEnBogota()}
                  minimo={PRIMERA_FECHA}
                  valor={personalizado.desde}
                />
              </View>
              <View style={styles.fecha}>
                <CampoDeFecha
                  corta
                  alCambiar={cambiar((hasta: string) => setPersonalizado((p) => ({ ...p, hasta })))}
                  etiqueta={t(`${k}.toLabel`)}
                  maximo={hoyEnBogota()}
                  minimo={personalizado.desde || PRIMERA_FECHA}
                  valor={personalizado.hasta}
                />
              </View>
            </View>
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>
              {hayRangoCompleto && !rangoOk ? t(`${k}.rangeError`) : t(`${k}.customHint`)}
            </Text>
          </View>
        ) : null}
        <OpcionesDeUna
          conTitulo
          unaFila
          alElegir={cambiar(setEstado)}
          etiqueta={t(`${k}.stateLabel`)}
          opciones={[
            { id: "TODOS", texto: t(`${k}.stateAll`) },
            { id: "PENDIENTE", texto: t(`${k}.statePending`) },
            { id: "ARCHIVADA", texto: t(`${k}.stateArchived`) },
          ]}
          valor={estado}
        />
      </ScrollView>

      {/* El conteo y «Descargar» quedan fijos al pie: no se esconden al final del formulario. */}
      <View style={[styles.pie, { borderTopColor: theme.border }]}>
        <View accessibilityLiveRegion="polite" style={styles.conteo}>
          {contando ? <Text style={{ color: theme.textMuted }}>{t(`${k}.counting`)}</Text> : null}
          {conteo && !pasaDelMaximo ? (
            <Text style={{ color: theme.text, fontWeight: "600" }}>
              {t(`${k}.count`, { count: conteo.total })}
            </Text>
          ) : null}
          {pasaDelMaximo && conteo ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {t(`${k}.overLimit`, { total: conteo.total, max: conteo.maximo })}
            </Text>
          ) : null}
          {falloConteo ? (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {t(`${k}.countError`)}
            </Text>
          ) : null}
          {!pasaDelMaximo ? (
            <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.limitHint`)}</Text>
          ) : null}
        </View>

        <BotonDescargar
          alTerminar={() => setDescargado(true)}
          archivo={() =>
            archivoDelHistorial(idConjunto, nombreConjunto, filtro, formato, t(`${k}.title`))
          }
          deshabilitado={!puedeDescargar}
          etiqueta={t(`${k}.confirm`)}
          generando={t(`${k}.downloading`)}
          respaldoDeError={t(`${k}.error`)}
        />
        {descargado ? (
          <Text accessibilityLiveRegion="polite" style={{ color: theme.link, fontWeight: "600" }}>
            {t(`${k}.success`)}
          </Text>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  hoja: { paddingBottom: 32 },
  scroll: { flexShrink: 1 },
  contenido: { padding: 16, gap: 14 },
  titulo: { fontSize: 18, fontWeight: "700" },
  campo: { gap: 6 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  fechas: { gap: 8 },
  // En iPhone el calendario se dibuja dentro del campo y necesita todo el ancho: ahí las fechas van apiladas.
  filaFechas: { flexDirection: Platform.OS === "ios" ? "column" : "row", gap: 12 },
  fecha: { flex: Platform.OS === "ios" ? undefined : 1 },
  conteo: { gap: 4 },
  pie: { paddingHorizontal: 16, paddingTop: 12, gap: 8, borderTopWidth: 1 },
});
