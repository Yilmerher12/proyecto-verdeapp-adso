import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { SelectorConjunto, type OpcionConjunto } from "@/components/SelectorConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useTheme } from "@/hooks/use-theme";
import { necesitaAuditoria, type ConjuntoAutorizado } from "@/reciclador/reglas";

// ¿Qué? «Mis conjuntos»: el selector del conjunto que está atendiendo, con su dirección y localidad.
// ¿Para qué? El conjunto elegido decide la visita y la auditoría de todo el Inicio. Con un solo conjunto no se dibuja el
//           selector (lo decide `SelectorConjunto`). La llegada y el SHUT se ven en «Tu visita».
// ¿Impacto? Un conjunto que necesita auditoría esta semana lleva un punto con su texto en la hoja del selector.
export function TarjetaConjuntoReciclador({
  conjuntos,
  activo,
  ultimas,
  alElegir,
}: {
  conjuntos: ConjuntoAutorizado[];
  activo: ConjuntoAutorizado;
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
    <Tarjeta estilo={styles.tarjeta}>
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
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: 12, gap: 8 },
  titulo: { fontSize: 18, fontWeight: "700" },
  nombre: { fontSize: 16, fontWeight: "600" },
});
