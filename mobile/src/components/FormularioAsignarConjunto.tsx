import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  asignarConjuntoAdicional,
  buscarAdministradores,
  type AdministradorResumen,
} from "@/admin-sistema/api";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { BuscadorDeConjuntos, type ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useLocalidades } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";

const SIN_LOCALIDAD = "";
const ESPERA_BUSQUEDA_MS = 350;
const RUTA_SIN_ADMINISTRADOR = "/api/v1/geography/conjuntos/sin-administrador";

// ¿Qué? El formulario de «Asignar conjunto» en tres pasos: buscar al administrador, elegir la localidad y el conjunto sin administrador, y
//       confirmar. Se asigna UN conjunto por vez.
// ¿Para qué? Es `AsignarConjuntoAdicionalForm.tsx` de la web, en pantalla completa (sección 4 del prototipo). Sirve para darle un conjunto
//           más a alguien que ya es administrador, sin tener que invitarlo de nuevo.
// ¿Impacto? La búsqueda de administradores espera 350 ms después de la última letra y descarta respuestas viejas. Elegir a otro
//           administrador borra la localidad y el conjunto elegidos. Si el servidor rechaza, se dice el motivo y no se pierde nada de lo
//           elegido. Al asignar bien se llama a `alAsignado` con el nombre del conjunto.
export function FormularioAsignarConjunto({
  alCancelar,
  alAsignado,
}: {
  alCancelar: () => void;
  alAsignado: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const k = "adminSistema.asignar";
  const localidades = useLocalidades();
  const [escrita, setEscrita] = useState("");
  const [resultados, setResultados] = useState<AdministradorResumen[]>([]);
  const [buscado, setBuscado] = useState(false);
  const [cargandoBusqueda, setCargandoBusqueda] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null);
  const [elegido, setElegido] = useState<AdministradorResumen | null>(null);
  const [localidad, setLocalidad] = useState(SIN_LOCALIDAD);
  const [conjunto, setConjunto] = useState<ConjuntoBuscado | null>(null);
  const [buscandoConjunto, setBuscandoConjunto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ¿Qué? Busca a los administradores cuando se deja de escribir. Si se escribe otra cosa antes de que llegue la respuesta, esa respuesta
  //       se descarta (`vigente`).
  useEffect(() => {
    const texto = escrita.trim();
    if (!texto) return;
    let vigente = true;
    const id = setTimeout(() => {
      setCargandoBusqueda(true);
      buscarAdministradores(texto)
        .then((datos) => {
          if (!vigente) return;
          setResultados(datos);
          setBuscado(true);
          setErrorBusqueda(null);
        })
        .catch((fallo) => {
          if (vigente) setErrorBusqueda(mensajeDeError(fallo, t(`${k}.errorBusqueda`), t));
        })
        .finally(() => {
          if (vigente) setCargandoBusqueda(false);
        });
    }, ESPERA_BUSQUEDA_MS);
    return () => {
      vigente = false;
      clearTimeout(id);
    };
  }, [escrita, t]);

  function cambiarBusqueda(texto: string) {
    setEscrita(texto);
    if (!texto.trim()) {
      setResultados([]);
      setBuscado(false);
    }
  }

  function elegirAdministrador(a: AdministradorResumen) {
    setElegido(a);
    setLocalidad(SIN_LOCALIDAD);
    setConjunto(null);
    setError(null);
  }

  const opciones = [
    { id: SIN_LOCALIDAD, nombre: t(`${k}.elegirLocalidad`) },
    ...localidades.map((l) => ({ id: String(l.id_localidad), nombre: l.nombre_localidad })),
  ];

  const { pedirConfirmacion: pedir, ventana } = useConfirmar();
  function pedirConfirmacion() {
    if (!elegido || !conjunto) return;
    pedir({
      titulo: t(`${k}.confirmarTitulo`),
      mensaje: t(`${k}.confirmarCuerpo`, {
        conjunto: conjunto.nombre_conjunto,
        nombre: `${elegido.nombre} ${elegido.apellidos}`.trim(),
      }),
      confirmar: t(`${k}.confirmarSi`),
      alConfirmar: () => void asignar(),
    });
  }

  async function asignar() {
    if (!elegido || !conjunto) return;
    setEnviando(true);
    setError(null);
    try {
      await asignarConjuntoAdicional(elegido.id_administrador, conjunto.id_conjunto_residencial);
    } catch (fallo) {
      setError(mensajeDeError(fallo, t(`${k}.errorPorDefecto`), t));
      setEnviando(false);
      return;
    }
    alAsignado();
  }

  return (
    <View style={styles.formulario}>
      <Text style={{ color: theme.textMuted }}>{t(`${k}.descripcion`)}</Text>

      <View style={styles.grupo}>
        <Text accessibilityRole="header" style={[styles.etiqueta, { color: theme.text }]}>
          {t(`${k}.paso1`)}
        </Text>
        <TextInput
          accessibilityLabel={t(`${k}.buscar`)}
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={cambiarBusqueda}
          placeholder={t(`${k}.placeholder`)}
          placeholderTextColor={theme.textMuted}
          returnKeyType="search"
          value={escrita}
          style={[
            styles.campo,
            { backgroundColor: theme.field, borderColor: theme.borderControl, color: theme.text },
          ]}
        />
        {!escrita.trim() ? (
          <Text style={{ color: theme.textMuted, fontSize: 13 }}>{t(`${k}.pista`)}</Text>
        ) : null}
        {cargandoBusqueda ? <ActivityIndicator color={theme.accent} /> : null}
        {errorBusqueda ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {errorBusqueda}
          </Text>
        ) : null}
        {buscado && resultados.length === 0 && !cargandoBusqueda ? (
          <Text style={{ color: theme.textMuted }}>{t(`${k}.sinResultados`)}</Text>
        ) : null}
        {resultados.map((a) => {
          const marcado = elegido?.id_administrador === a.id_administrador;
          return (
            <Pressable
              key={a.id_administrador}
              accessibilityLabel={`${a.nombre} ${a.apellidos}, ${a.correo_electronico}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: marcado }}
              onPress={() => elegirAdministrador(a)}
              style={[
                styles.tarjeta,
                {
                  backgroundColor: theme.card,
                  borderColor: marcado ? theme.accent : theme.border,
                  borderWidth: marcado ? 2 : 1,
                },
              ]}
            >
              <Text style={{ color: theme.text, fontWeight: "600" }}>
                {`${a.nombre} ${a.apellidos}`.trim()}
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>{a.correo_electronico}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                {a.conjuntos_actuales.length
                  ? `${t(`${k}.administra`)} ${a.conjuntos_actuales.join(", ")}`
                  : t(`${k}.ningunConjunto`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {elegido ? (
        <View style={styles.grupo}>
          <Text accessibilityRole="header" style={[styles.etiqueta, { color: theme.text }]}>
            {t(`${k}.paso2`)}
          </Text>
          <SelectorConjunto
            sinBuscador
            activo={localidad}
            conjuntos={opciones}
            etiqueta={t(`${k}.localidad`)}
            onCambiar={(id) => {
              setLocalidad(id);
              setConjunto(null);
            }}
            textos={{
              elegir: t("adminSistema.filtros.elegirLocalidad"),
              buscar: t("adminSistema.filtros.buscarLocalidad"),
              sinResultados: t("adminSistema.filtros.sinLocalidades"),
            }}
          />
          {localidad === SIN_LOCALIDAD ? (
            <Text style={[styles.pista, { borderColor: theme.border, color: theme.textMuted }]}>
              {t(`${k}.primeroLocalidad`)}
            </Text>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setBuscandoConjunto(true)}
              style={[
                styles.campo,
                styles.centrado,
                { backgroundColor: theme.field, borderColor: theme.borderControl },
              ]}
            >
              <Text style={{ color: theme.text }}>
                {conjunto ? conjunto.nombre_conjunto : t(`${k}.buscarConjunto`)}
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}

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
          accessibilityState={{ disabled: !elegido || !conjunto || enviando, busy: enviando }}
          disabled={!elegido || !conjunto || enviando}
          onPress={pedirConfirmacion}
          style={[
            styles.boton,
            {
              backgroundColor: theme.accent,
              opacity: !elegido || !conjunto || enviando ? 0.5 : 1,
            },
          ]}
        >
          {enviando ? (
            <ActivityIndicator color={theme.onAccent} />
          ) : (
            <Text style={[styles.textoBoton, { color: theme.onAccent }]}>{t(`${k}.asignar`)}</Text>
          )}
        </Pressable>
      </View>

      <BuscadorDeConjuntos
        alAceptar={([c]) => setConjunto(c)}
        alCerrar={() => setBuscandoConjunto(false)}
        localidadId={localidad === SIN_LOCALIDAD ? null : Number(localidad)}
        ruta={RUTA_SIN_ADMINISTRADOR}
        titulo={t(`${k}.tituloBuscador`)}
        visible={buscandoConjunto}
      />
      {ventana}
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: { gap: 16 },
  grupo: { gap: 8 },
  etiqueta: { fontSize: 15, fontWeight: "700" },
  campo: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, minHeight: 48 },
  centrado: { justifyContent: "center" },
  tarjeta: { borderRadius: 12, padding: 12, gap: 2, minHeight: 64 },
  pista: { borderWidth: 1, borderStyle: "dashed", borderRadius: 12, padding: 12, fontSize: 13 },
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
