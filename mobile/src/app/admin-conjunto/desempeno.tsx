import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Download } from "lucide-react-native";

import { api } from "@/api/cliente";
import { nombreArchivoDesempeno } from "@/api/descargas";
import type { components } from "@/api/esquema-api";
import { BotonDescargar } from "@/components/BotonDescargar";
import { EsqueletoLista, EstadoDeError, EstadoVacio } from "@/components/EstadosComunes";
import { OpcionesDeUna } from "@/components/OpcionesDeUna";
import { Pantalla } from "@/components/Pantalla";
import { PanelDesempeno } from "@/components/PanelDesempeno";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { PERIODOS_SEMANAS, SEMANAS_POR_DEFECTO } from "@/desempeno/periodos";
import { useConjuntosAdministrados } from "@/hooks/use-conjuntos-administrados";
import { useTheme } from "@/hooks/use-theme";

// ¿Qué? Pantalla «Desempeño» del Administrador de Conjunto: el mismo panel del Residente, con un selector de conjunto y las pastillas
//       de período (4, 8 o 12 semanas).
// ¿Para qué? Es `AdminConjuntoDesempenoPage.tsx` de la web (sección 6 del prototipo). Compara cómo va cada uno de sus conjuntos.
// ¿Impacto? Con un solo conjunto no hay selector. Cambiar de conjunto o de período recarga el panel. «Descargar PDF» baja el desempeño
//           de ESE conjunto y período y abre el menú de compartir del teléfono (`BotonDescargar`); se apaga, con una nota, cuando el período
//           no tiene auditorías (issue #827). «Todas» pide el historial solo del conjunto elegido (issues #932 y #933).
type Historial = components["schemas"]["AuditoriasListResponse"];

export default function Desempeno() {
  const { t } = useTranslation();
  const theme = useTheme();
  const datos = useConjuntosAdministrados();
  const [elegido, setElegido] = useState("");
  const [semanas, setSemanas] = useState<(typeof PERIODOS_SEMANAS)[number]>(SEMANAS_POR_DEFECTO);
  const idConjunto = datos.conjuntos.find((c) => c.id_conjunto_residencial === elegido)
    ? elegido
    : (datos.conjuntos[0]?.id_conjunto_residencial ?? "");

  async function cargarHistorial(limit: number, offset: number) {
    const { data } = await api.get<Historial>("/api/v1/auditorias-conjunto/historial", {
      params: { limit, offset, id_conjunto: idConjunto },
    });
    return data;
  }

  if (datos.cargando) {
    return (
      <Pantalla>
        <EsqueletoLista filas={4} />
      </Pantalla>
    );
  }
  if (datos.error && datos.conjuntos.length === 0) {
    return (
      <Pantalla>
        <EstadoDeError error={datos.error} alReintentar={() => void datos.recargar()} />
      </Pantalla>
    );
  }
  if (datos.conjuntos.length === 0) {
    return (
      <Pantalla>
        <EstadoVacio
          titulo={t("desempeno.sinConjuntosTitulo")}
          mensaje={t("desempeno.noConjuntos")}
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <PanelDesempeno
        cabecera={(hayAuditorias) => (
          <View style={styles.cabecera}>
            <SelectorConjunto
              activo={idConjunto}
              conjuntos={datos.conjuntos.map((c) => ({
                id: c.id_conjunto_residencial,
                nombre: c.nombre_conjunto,
              }))}
              etiqueta={t("desempeno.conjuntoTabs")}
              onCambiar={setElegido}
            />
            <OpcionesDeUna
              alElegir={(id) => setSemanas(Number(id) as (typeof PERIODOS_SEMANAS)[number])}
              etiqueta={t("desempeno.periodoLabel")}
              opciones={PERIODOS_SEMANAS.map((n) => ({
                id: String(n),
                texto: t("desempeno.periodoCorto", { semanas: n }),
                accesibilidad: t("desempeno.periodoOpcion", { semanas: n }),
              }))}
              valor={String(semanas)}
              unaFila
            />
            <BotonDescargar
              deshabilitado={hayAuditorias !== true}
              archivo={() => ({
                ruta: "/api/v1/auditorias-conjunto/desempeno/pdf",
                params: { id_conjunto: idConjunto, semanas },
                nombre: nombreArchivoDesempeno(
                  datos.conjuntos.find((c) => c.id_conjunto_residencial === idConjunto)
                    ?.nombre_conjunto ?? "conjunto",
                  semanas,
                ),
                mimeType: "application/pdf",
                tituloDelMenu: t("desempeno.menuPdf"),
              })}
              etiqueta={t("desempeno.descargar")}
              accesibilidad={t("desempeno.descargarPdf")}
              icono={Download}
              generando={t("desempeno.descargando")}
              respaldoDeError={t("desempeno.descargarError")}
            />
            {hayAuditorias === false ? (
              <Text style={{ color: theme.textMuted }}>{t("desempeno.sinAuditoriasParaPdf")}</Text>
            ) : null}
          </View>
        )}
        idConjunto={idConjunto}
        semanas={semanas}
        cargarHistorial={cargarHistorial}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({ cabecera: { gap: 16 } });
