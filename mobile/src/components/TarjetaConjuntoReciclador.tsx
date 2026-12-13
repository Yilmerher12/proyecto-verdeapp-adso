import { StyleSheet, Text, View } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { SelectorConjunto, type OpcionConjunto } from "@/components/SelectorConjunto";
import { useTheme } from "@/hooks/use-theme";
import {
  necesitaAuditoria,
  type ConjuntoAutorizado,
  type EstadoRecicladorConjunto,
} from "@/reciclador/reglas";

// ¿Qué? «Mis conjuntos»: el selector del conjunto que está atendiendo, su dirección y localidad, y su estado («Estás en el
//       conjunto» o «No has llegado», «SHUT lleno» o «SHUT libre»).
// ¿Para qué? Es la parte de conjuntos del Inicio del Reciclador (prototipo, sección 3.2). El conjunto elegido decide el estado, los
//           botones y la auditoría de todo el Inicio. Con un solo conjunto no se dibuja el selector (lo decide `SelectorConjunto`).
// ¿Impacto? Un conjunto que necesita auditoría esta semana lleva un punto con su texto en la hoja del selector. Cada estado va con
//           ícono y texto, nunca solo con color. Si el estado de ese conjunto no llegó del servidor, no se dibujan las etiquetas.
export function TarjetaConjuntoReciclador({
  conjuntos,
  activo,
  estado,
  ultimas,
  alElegir,
}: {
  conjuntos: ConjuntoAutorizado[];
  activo: ConjuntoAutorizado;
  estado: EstadoRecicladorConjunto | undefined;
  ultimas: Record<string, string>;
  alElegir: (id: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  const opciones: OpcionConjunto[] = conjuntos.map((c) => ({
    id: c.id_conjunto_residencial,
    nombre: c.nombre_conjunto,
    marca: necesitaAuditoria(ultimas, c.id_conjunto_residencial) ? (
      <Text
        accessibilityLabel={t("inicioReciclador.necesitaAuditoria")}
        style={{ color: theme.warning }}
      >
        ●
      </Text>
    ) : undefined,
  }));

  return (
    <View style={[styles.tarjeta, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text accessibilityRole="header" style={[styles.titulo, { color: theme.text }]}>
        {t("inicioReciclador.misConjuntos")}
      </Text>
      <SelectorConjunto
        conjuntos={opciones}
        activo={activo.id_conjunto_residencial}
        onCambiar={alElegir}
        etiqueta={t("inicioReciclador.selectorLabel")}
      />
      {/* ¿Qué? Con selector el nombre ya se ve en la fila del selector; sin él (un solo conjunto) se escribe aquí. */}
      {conjuntos.length <= 1 ? (
        <Text style={[styles.nombre, { color: theme.text }]}>{activo.nombre_conjunto}</Text>
      ) : null}
      <Text style={{ color: theme.textMuted }}>
        {activo.direccion} · {activo.nombre_localidad}
      </Text>
      {estado ? (
        <View style={styles.etiquetas}>
          <Etiqueta
            icono={
              estado.presente
                ? { ios: "checkmark.circle.fill", android: "check_circle" }
                : { ios: "circle", android: "radio_button_unchecked" }
            }
            texto={t(estado.presente ? "inicioReciclador.presente" : "inicioReciclador.ausente")}
            resaltada={estado.presente}
          />
          <Etiqueta
            icono={
              estado.shut_lleno
                ? { ios: "exclamationmark.triangle.fill", android: "warning" }
                : { ios: "checkmark.circle", android: "check_circle" }
            }
            texto={t(
              estado.shut_lleno ? "inicioReciclador.shutLleno" : "inicioReciclador.shutLibre",
            )}
            aviso={estado.shut_lleno}
          />
        </View>
      ) : null}
    </View>
  );
}

function Etiqueta({
  icono,
  texto,
  resaltada = false,
  aviso = false,
}: {
  icono: SymbolViewProps["name"];
  texto: string;
  resaltada?: boolean;
  aviso?: boolean;
}) {
  const theme = useTheme();
  const fondo = aviso ? theme.warningSoft : resaltada ? theme.accent : theme.inset;
  const color = aviso ? theme.onWarningSoft : resaltada ? theme.onAccent : theme.text;
  return (
    <View style={[styles.etiqueta, { backgroundColor: fondo }]}>
      <SymbolView name={icono} size={16} tintColor={color} />
      <Text style={{ color, fontWeight: "600" }}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 8 },
  titulo: { fontSize: 18, fontWeight: "700" },
  nombre: { fontSize: 16, fontWeight: "600" },
  etiquetas: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  etiqueta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    borderRadius: 999,
    paddingHorizontal: 10,
  },
});
