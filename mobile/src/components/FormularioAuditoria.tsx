import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTranslation } from "react-i18next";

import { Boton } from "@/components/Boton";
import { BotonesFijos } from "@/components/BotonesFijos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { FranjaResultado } from "@/components/FranjaResultado";
import { IconoNivel } from "@/components/IconoNivel";
import { LeccionesMarcadas } from "@/components/LeccionesMarcadas";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { Espacios } from "@/constants/theme";
import type { NivelDesempeno } from "@/desempeno/calculos";
import { NIVELES, TONO_SUAVE } from "@/desempeno/niveles";
import type { Leccion, Tema } from "@/hooks/use-temas-auditoria";
import { useTheme } from "@/hooks/use-theme";
import type { ConjuntoAutorizado } from "@/reciclador/reglas";

// ¿Qué? Mismo máximo de la descripción en la web (`AUDITORIA_DESCRIPCION_MAX_LENGTH`) y del backend.
export const DESCRIPCION_MAX = 255;

export type DatosAuditoria = {
  idConjunto: string;
  nivel: NivelDesempeno;
  tema: string;
  descripcion: string;
  lecciones: string[];
};

const ORDEN_NIVELES: NivelDesempeno[] = ["BUENA", "REGULAR", "DEFICIENTE"];

// ¿Qué? El formulario de auditoría en tres tarjetas (conjunto y tema; resultado y descripción; fotos) con «Cancelar» y
//       «Enviar auditoría» fijos abajo (issue #930).
// ¿Para qué? Es `AuditoriaConjuntoForm.tsx` de la web en pantalla completa. Las auditorías no tienen puntaje: solo Bueno,
//           Regular o Malo.
// ¿Impacto? Al elegir un nivel la tarjeta toma su color y la carita salta. El nivel tiene carita, nombre y estado
//           «seleccionado», así el color no es la única señal. «Enviar» queda apagado mientras falte conjunto, nivel, tema o
//           `fotos` (1 a 3, obligatorias), y la línea «Falta: …» dice qué. `fotos` es lo que ya tiene la pantalla; este
//           formulario no las maneja. El selector de conjunto solo se ve si el Reciclador atiende más de uno.
//           `alCancelar` recibe si hay algo escrito que se perdería. `deshabilitado` apaga todo mientras se envía.
export function FormularioAuditoria({
  conjuntos,
  temas,
  lecciones = [],
  conjuntoInicial,
  fotos,
  deshabilitado = false,
  alEnviar,
  alCancelar,
  fotosSlot,
}: {
  conjuntos: ConjuntoAutorizado[];
  temas: Tema[];
  lecciones?: Leccion[];
  conjuntoInicial?: string;
  fotos: number;
  deshabilitado?: boolean;
  alEnviar: (datos: DatosAuditoria) => void;
  alCancelar: (hayDatos: boolean) => void;
  fotosSlot?: ReactNode;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [idConjunto, setIdConjunto] = useState(
    conjuntos.find((c) => c.id_conjunto_residencial === conjuntoInicial)?.id_conjunto_residencial ??
      conjuntos[0]?.id_conjunto_residencial ??
      "",
  );
  const [nivel, setNivel] = useState<NivelDesempeno | null>(null);
  const [tema, setTema] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [marcadas, setMarcadas] = useState<string[]>([]);
  const delTema = lecciones.filter((l) => l.idTema === tema);

  const faltan = [
    !idConjunto && t("auditorias.form.faltaConjunto"),
    !tema && t("auditorias.form.faltaTema"),
    !nivel && t("auditorias.form.faltaResultado"),
    fotos === 0 && t("auditorias.form.faltaFoto"),
  ].filter(Boolean);
  const conjunto = conjuntos.find((c) => c.id_conjunto_residencial === idConjunto);

  return (
    <>
      <ScrollDeFormulario
        contentContainerStyle={styles.formulario}
        keyboardShouldPersistTaps="handled"
      >
        <Tarjeta>
          <Text style={[styles.etiqueta, { color: theme.text }]}>
            {t("auditorias.form.conjuntoLabel")}
          </Text>
          {conjuntos.length > 1 ? (
            <SelectorConjunto
              conjuntos={conjuntos.map((c) => ({
                id: c.id_conjunto_residencial,
                nombre: c.nombre_conjunto,
              }))}
              activo={idConjunto}
              onCambiar={setIdConjunto}
              etiqueta={t("auditorias.form.conjuntoLabel")}
            />
          ) : (
            <Text style={{ color: theme.text, fontSize: 16 }}>{conjunto?.nombre_conjunto}</Text>
          )}
          <Text style={[styles.etiqueta, { color: theme.text }]}>
            {t("auditorias.form.temaLabel")}
          </Text>
          <SelectorConjunto
            conjuntos={[{ id: "", nombre: t("auditorias.form.temaPlaceholder") }, ...temas]}
            activo={tema}
            onCambiar={(id) => {
              setTema(id);
              setMarcadas([]);
            }}
            etiqueta={t("auditorias.form.temaLabel")}
            textos={{
              elegir: t("auditorias.form.temaElegir"),
              buscar: t("auditorias.form.temaBuscar"),
              sinResultados: t("auditorias.form.temaSinResultados"),
            }}
          />
        </Tarjeta>

        <Tarjeta estilo={styles.resultado}>
          <FranjaResultado
            nivel={nivel}
            saltar
            subtitulo={t(`auditorias.form.${nivel ? "resultadoVista" : "resultadoElige"}`)}
            titulo={nivel ? t(`desempeno.niveles.${nivel}`) : t("auditorias.form.resultadoTitulo")}
          />
          <View
            accessibilityLabel={t("auditorias.form.nivelLabel")}
            accessibilityRole="radiogroup"
            style={styles.niveles}
          >
            {ORDEN_NIVELES.map((n) => {
              const elegido = nivel === n;
              const relleno = theme[NIVELES[n].relleno];
              return (
                <Pressable
                  key={n}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: elegido, disabled: deshabilitado }}
                  disabled={deshabilitado}
                  onPress={() => setNivel(n)}
                  style={styles.nivel}
                >
                  <View
                    style={[
                      styles.circulo,
                      { backgroundColor: elegido ? relleno : relleno + TONO_SUAVE },
                      elegido && styles.circuloElegido,
                    ]}
                  >
                    <IconoNivel
                      nivel={n}
                      tamano={30}
                      variante="linea"
                      color={elegido ? theme[NIVELES[n].numero] : theme.text}
                    />
                  </View>
                  <Text style={{ color: theme.text, fontWeight: elegido ? "700" : "500" }}>
                    {t(`desempeno.niveles.${n}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {nivel && nivel !== "BUENA" && delTema.length > 0 && (
            <LeccionesMarcadas
              lecciones={delTema}
              marcadas={marcadas}
              alCambiar={setMarcadas}
              deshabilitado={deshabilitado}
            />
          )}
          <View style={styles.descripcion}>
            <CampoDeTexto
              etiqueta={t("auditorias.form.descripcionLabel")}
              valor={descripcion}
              alCambiar={setDescripcion}
              placeholder={t("auditorias.form.descripcionPlaceholder")}
              multiline
              maxLength={DESCRIPCION_MAX}
              ayuda={`${descripcion.length}/${DESCRIPCION_MAX}`}
            />
          </View>
        </Tarjeta>

        {fotosSlot}
      </ScrollDeFormulario>

      <BotonesFijos>
        <View style={styles.pie}>
          {faltan.length > 0 ? (
            <Text style={[styles.falta, { color: theme.textMuted }]}>
              {t("auditorias.form.falta", { cosas: faltan.join(", ") })}
            </Text>
          ) : null}
          <View style={styles.botones}>
            <Boton
              alPresionar={() => alCancelar(!!nivel || !!tema || !!descripcion || fotos > 0)}
              deshabilitado={deshabilitado}
              estilo={styles.cancelar}
              etiqueta={t("common.cancel")}
              variante="secundario"
            />
            <Boton
              alPresionar={() => {
                if (nivel) {
                  alEnviar({
                    idConjunto,
                    nivel,
                    tema,
                    descripcion: descripcion.trim(),
                    lecciones: nivel === "BUENA" ? [] : marcadas,
                  });
                }
              }}
              deshabilitado={faltan.length > 0 || deshabilitado}
              estilo={styles.enviar}
              etiqueta={t("auditorias.form.submit")}
            />
          </View>
        </View>
      </BotonesFijos>
    </>
  );
}

const styles = StyleSheet.create({
  formulario: { padding: Espacios.l, gap: Espacios.m },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  resultado: { padding: 0, gap: 0, overflow: "hidden" },
  niveles: { flexDirection: "row", paddingTop: Espacios.m },
  nivel: { flex: 1, alignItems: "center", gap: Espacios.xs, minHeight: 48 },
  circulo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  circuloElegido: { transform: [{ scale: 1.12 }] },
  descripcion: { padding: Espacios.l },
  pie: { flex: 1, gap: Espacios.s },
  falta: { fontSize: 13, textAlign: "center" },
  botones: { flexDirection: "row", gap: Espacios.s },
  cancelar: { flex: 1, paddingHorizontal: Espacios.s },
  enviar: { flex: 1.4, paddingHorizontal: Espacios.s },
});
