import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { CORREO_MAX_LENGTH, correoValido } from "@/admin-conjunto/correo";
import { invitarAdministrador } from "@/admin-sistema/api";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { BuscadorDeConjuntos, type ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useLocalidades } from "@/hooks/use-localidades";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useTheme } from "@/hooks/use-theme";

const SIN_LOCALIDAD = "";

// ¿Qué? El formulario de «Invitar administrador»: el correo de la persona, la localidad y los conjuntos que va a administrar. Pide una
//       confirmación antes de enviar la invitación.
// ¿Para qué? Es `InvitarAdminConjuntoForm.tsx` de la web, en pantalla completa (sección 4 del prototipo). La persona invitada define su
//           propia contraseña al aceptar. Elegir primero la localidad acota la búsqueda de conjuntos y evita nombres repetidos.
// ¿Impacto? El correo se valida al salir del campo y al enviar; hace falta al menos un conjunto. Si el servidor rechaza (por ejemplo un
//           conjunto que ya tiene administrador) se dice el motivo y no se pierde nada de lo escrito ni lo elegido. Al enviar bien se
//           llama a `alInvitado` con el correo para que la pantalla vuelva a la lista y avise.
export function FormularioInvitarAdministrador({
  alCancelar,
  alInvitado,
}: {
  alCancelar: () => void;
  alInvitado: (correo: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminSistema.invitar";
  const localidades = useLocalidades();
  const [correo, setCorreo] = useState("");
  const [localidad, setLocalidad] = useState(SIN_LOCALIDAD);
  const [elegidos, setElegidos] = useState<ConjuntoBuscado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorCorreo = !correo.trim()
    ? t(`${k}.correoRequerido`)
    : !correoValido(correo)
      ? t("auth.register.validation.emailInvalid")
      : undefined;
  const errorConjuntos = elegidos.length === 0 ? t(`${k}.sinConjuntos`) : undefined;

  const opciones = [
    { id: SIN_LOCALIDAD, nombre: t(`${k}.elegirLocalidad`) },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];

  const { pedirConfirmacion: pedir, ventana } = useConfirmar();
  function pedirConfirmacion() {
    setTocado(true);
    if (errorCorreo || errorConjuntos) return;
    pedir({
      titulo: t(`${k}.confirmarTitulo`),
      mensaje: t(`${k}.confirmarCuerpo`, { correo: correo.trim(), count: elegidos.length }),
      confirmar: t(`${k}.confirmarSi`),
      alConfirmar: () => void invitar(),
    });
  }

  async function invitar() {
    setEnviando(true);
    setError(null);
    try {
      await invitarAdministrador(
        correo,
        elegidos.map((c) => c.id_conjunto_residencial),
      );
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorPorDefecto`), t));
      setEnviando(false);
      return;
    }
    alInvitado(correo.trim());
  }

  return (
    <View style={styles.formulario}>
      <Text style={{ color: theme.textMuted }}>{t(`${k}.descripcion`)}</Text>
      <CampoDeTexto
        alCambiar={(texto) => {
          setCorreo(texto);
          setError(null);
        }}
        autoComplete="email"
        error={tocado ? errorCorreo : undefined}
        etiqueta={t(`${k}.correo`)}
        keyboardType="email-address"
        maxLength={CORREO_MAX_LENGTH}
        onBlur={() => setTocado(true)}
        placeholder={t("common.emailPlaceholder")}
        valor={correo}
      />

      <View style={styles.grupo}>
        <Text style={[styles.etiqueta, { color: theme.text }]}>{t(`${k}.localidad`)}</Text>
        <SelectorConjunto
          sinBuscador
          activo={localidad}
          conjuntos={opciones}
          etiqueta={t(`${k}.localidad`)}
          onCambiar={setLocalidad}
          textos={{
            elegir: t("adminSistema.filtros.elegirLocalidad"),
            buscar: t("adminSistema.filtros.buscarLocalidad"),
            sinResultados: t("adminSistema.filtros.sinLocalidades"),
          }}
        />
      </View>

      <View style={styles.grupo}>
        <Text style={[styles.etiqueta, { color: theme.text }]}>{t(`${k}.conjuntos`)}</Text>
        {localidad === SIN_LOCALIDAD ? (
          <Text style={[styles.pista, { borderColor: theme.border, color: theme.textMuted }]}>
            {t(`${k}.primeroLocalidad`)}
          </Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setBuscando(true)}
            style={[
              styles.buscar,
              { backgroundColor: theme.field, borderColor: theme.borderControl },
            ]}
          >
            <Text style={{ color: theme.text }}>{t(`${k}.buscarConjuntos`)}</Text>
          </Pressable>
        )}
        {elegidos.map((c) => (
          <Tarjeta key={c.id_conjunto_residencial} estilo={styles.elegido}>
            <View style={styles.textoElegido}>
              <Text style={{ color: theme.text, fontWeight: "600" }}>{c.nombre_conjunto}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>{c.nombre_localidad}</Text>
            </View>
            <Pressable
              accessibilityLabel={t(`${k}.quitar`, { nombre: c.nombre_conjunto })}
              accessibilityRole="button"
              onPress={() =>
                setElegidos((actual) =>
                  actual.filter((o) => o.id_conjunto_residencial !== c.id_conjunto_residencial),
                )
              }
              style={styles.quitar}
            >
              <Text style={{ color: theme.text }}>✕</Text>
            </Pressable>
          </Tarjeta>
        ))}
        {elegidos.length > 0 ? (
          <Text style={[styles.pista, { borderWidth: 0, color: theme.textMuted }]}>
            {t(`${k}.seleccionados`, { count: elegidos.length })}
          </Text>
        ) : null}
        {tocado && errorConjuntos ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {errorConjuntos}
          </Text>
        ) : null}
      </View>

      {error ? (
        <Text accessibilityRole="alert" style={{ color: theme.error }}>
          {error}
        </Text>
      ) : null}

      <View style={styles.botones}>
        <Pressable
          accessibilityRole="button"
          disabled={enviando}
          onPress={alCancelar}
          style={[
            styles.boton,
            { backgroundColor: theme.inset, borderColor: theme.borderControl, borderWidth: 1 },
          ]}
        >
          <Text style={[styles.textoBoton, { color: theme.text }]}>{t("common.cancel")}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: enviando, busy: enviando }}
          disabled={enviando}
          onPress={pedirConfirmacion}
          style={[styles.boton, { backgroundColor: theme.accent, opacity: enviando ? 0.5 : 1 }]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t(`${k}.enviar`)}</Text>
          )}
        </Pressable>
      </View>

      <BuscadorDeConjuntos
        alAceptar={setElegidos}
        alCerrar={() => setBuscando(false)}
        elegidos={elegidos}
        localidadId={localidad === SIN_LOCALIDAD ? null : Number(localidad)}
        multiple
        visible={buscando}
      />
      {ventana}
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  grupo: { gap: 8 },
  etiqueta: { fontSize: 14, fontWeight: "600" },
  pista: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
  },
  buscar: {
    borderWidth: 1,
    borderRadius: 8,
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  elegido: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    minHeight: 56,
  },
  textoElegido: { flex: 1 },
  quitar: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  botones: { flexDirection: "row", gap: 12 },
  boton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    minHeight: 48,
  },
  textoBoton: { fontSize: 16, fontWeight: "600" },
});
