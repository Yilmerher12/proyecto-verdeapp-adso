import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTranslation } from "react-i18next";

import { etiquetaDeTema } from "@/auditoria/temas";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { IconoNivel } from "@/components/IconoNivel";
import { NIVELES } from "@/desempeno/niveles";
import type { NivelDesempeno } from "@/desempeno/calculos";
import { useTheme } from "@/hooks/use-theme";
import type { ConjuntoAutorizado } from "@/reciclador/reglas";

// ¿Qué? Mismo máximo de la descripción en la web (`AUDITORIA_DESCRIPCION_MAX_LENGTH`) y del backend.
export const DESCRIPCION_MAX = 255;

export type DatosAuditoria = {
  idConjunto: string;
  nivel: NivelDesempeno;
  tema: string;
  descripcion: string;
};

const ORDEN_NIVELES: NivelDesempeno[] = ["BUENA", "REGULAR", "DEFICIENTE"];

// ¿Qué? Los campos del formulario de auditoría: conjunto, nivel de desempeño, tema y descripción, más el botón de enviar.
// ¿Para qué? Es el formulario de `AuditoriaConjuntoForm.tsx` de la web, en pantalla completa (sección 4.2 del prototipo del
//           Reciclador). Las auditorías no tienen puntaje: solo Bueno, Regular o Malo.
// ¿Impacto? El nivel lleva ícono, color y nombre (el borde ya trae el color de su nivel desde el principio y, al elegirlo, se rellena), y debajo dice «Elegiste: …», así el color no es la única señal. El botón
//           queda apagado y dice «Completa el formulario» mientras falte conjunto, nivel, tema o `fotos` (1 a 3, obligatorias):
//           la web hace lo mismo. `fotos` es lo que ya tiene la pantalla; este formulario no las maneja. El selector de
//           conjunto solo se ve si el Reciclador atiende más de uno. `deshabilitado` apaga todo mientras se envía.
export function FormularioAuditoria({
  conjuntos,
  temas,
  conjuntoInicial,
  fotos,
  deshabilitado = false,
  alEnviar,
  fotosSlot,
}: {
  conjuntos: ConjuntoAutorizado[];
  temas: string[];
  conjuntoInicial?: string;
  fotos: number;
  deshabilitado?: boolean;
  alEnviar: (datos: DatosAuditoria) => void;
  fotosSlot?: React.ReactNode;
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

  const completo = !!idConjunto && !!nivel && !!tema && fotos > 0;
  const conjunto = conjuntos.find((c) => c.id_conjunto_residencial === idConjunto);

  return (
    <View style={styles.formulario}>
      <View style={styles.grupo}>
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
      </View>

      <View style={styles.grupo} accessibilityRole="radiogroup">
        <Text style={[styles.etiqueta, { color: theme.text }]}>
          {t("auditorias.form.nivelLabel")}
        </Text>
        <View style={styles.niveles}>
          {ORDEN_NIVELES.map((n) => {
            const elegido = nivel === n;
            return (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityState={{ selected: elegido, disabled: deshabilitado }}
                disabled={deshabilitado}
                onPress={() => setNivel(n)}
                style={[
                  styles.nivel,
                  {
                    backgroundColor: elegido ? theme[NIVELES[n].relleno] : theme.field,
                    borderColor: theme[NIVELES[n].relleno],
                    borderWidth: elegido ? 3 : 2,
                  },
                ]}
              >
                <IconoNivel
                  nivel={n}
                  tamano={22}
                  variante="linea"
                  color={elegido ? theme[NIVELES[n].numero] : theme.text}
                />
                <Text
                  style={{
                    color: elegido ? theme[NIVELES[n].numero] : theme.text,
                    fontWeight: elegido ? "700" : "500",
                  }}
                >
                  {t(`desempeno.niveles.${n}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {nivel ? (
          <Text accessibilityLiveRegion="polite" style={{ color: theme.textMuted }}>
            {t("auditorias.form.nivelElegido", { nivel: t(`desempeno.niveles.${nivel}`) })}
          </Text>
        ) : null}
      </View>

      <View style={styles.grupo}>
        <Text style={[styles.etiqueta, { color: theme.text }]}>
          {t("auditorias.form.temaLabel")}
        </Text>
        <SelectorConjunto
          conjuntos={[
            { id: "", nombre: t("auditorias.form.temaPlaceholder") },
            ...temas.map((c) => ({ id: c, nombre: etiquetaDeTema(c) })),
          ]}
          activo={tema}
          onCambiar={setTema}
          etiqueta={t("auditorias.form.temaLabel")}
          textos={{
            elegir: t("auditorias.form.temaElegir"),
            buscar: t("auditorias.form.temaBuscar"),
            sinResultados: t("auditorias.form.temaSinResultados"),
          }}
        />
      </View>

      <CampoDeTexto
        etiqueta={t("auditorias.form.descripcionLabel")}
        valor={descripcion}
        alCambiar={setDescripcion}
        placeholder={t("auditorias.form.descripcionPlaceholder")}
        multiline
        maxLength={DESCRIPCION_MAX}
        ayuda={`${descripcion.length}/${DESCRIPCION_MAX}`}
      />

      {fotosSlot}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !completo || deshabilitado }}
        disabled={!completo || deshabilitado}
        onPress={() => {
          if (completo && nivel)
            alEnviar({ idConjunto, nivel, tema, descripcion: descripcion.trim() });
        }}
        style={[
          styles.enviar,
          { backgroundColor: completo && !deshabilitado ? theme.accent : theme.inset },
        ]}
      >
        <Text
          style={{
            color: completo && !deshabilitado ? theme.onAccent : theme.textMuted,
            fontSize: 16,
            fontWeight: "700",
          }}
        >
          {completo ? t("auditorias.form.submit") : t("auditorias.form.submitIncomplete")}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  grupo: { gap: 8 },
  etiqueta: { fontSize: 14, fontWeight: "700" },
  niveles: { flexDirection: "row", gap: 8 },
  nivel: {
    flex: 1,
    minHeight: 64,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 4,
  },
  enviar: {
    minHeight: 52,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
});
