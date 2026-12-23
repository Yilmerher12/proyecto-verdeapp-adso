import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import {
  asignarConjuntoAdicional,
  buscarAdministradores,
  type AdministradorResumen,
} from "@/admin-sistema/api";
import { mensajeDeError } from "@/api/mensaje-de-error";
import { BuscadorDeConjuntos, type ConjuntoBuscado } from "@/components/BuscadorDeConjuntos";
import { Boton } from "@/components/Boton";
import { CampoConjunto } from "@/components/CampoConjunto";
import { CampoDeTexto } from "@/components/CampoDeTexto";
import { ScrollDeFormulario } from "@/components/ScrollDeFormulario";
import { SelectorConjunto } from "@/components/SelectorConjunto";
import { Tarjeta } from "@/components/Tarjeta";
import { useConfirmar } from "@/components/VentanaConfirmacion";
import { useLocalidades } from "@/hooks/use-localidades";
import { useTheme } from "@/hooks/use-theme";

const SIN_LOCALIDAD = "";
const ESPERA_BUSQUEDA_MS = 350;
const RUTA_SIN_ADMINISTRADOR = "/api/v1/geography/conjuntos/sin-administrador";

// ¿Qué? El formulario de «Asignar conjunto» en tres pasos: buscar al administrador, elegir la localidad y el conjunto sin administrador, y
//       confirmar. Al elegir a alguien queda arriba su resumen con «Cambiar». Se asigna UN conjunto por vez.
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

  // ¿Qué? Los conjuntos de un administrador: con uno, su nombre; con varios, la cuenta y los dos primeros (issue #890).
  function textoConjuntos(nombres: string[]) {
    if (nombres.length === 0) return t(`${k}.ningunConjunto`);
    if (nombres.length === 1) return `${t(`${k}.administra`)} ${nombres[0]}`;
    const resto = nombres.length - 2;
    const lista = nombres.slice(0, 2).join(", ");
    const mas = resto > 0 ? ` ${t(`${k}.yMas`, { count: resto })}` : "";
    return `${t(`${k}.cuantos`, { count: nombres.length })}: ${lista}${mas}`;
  }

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
    <>
      <ScrollDeFormulario
        contentContainerStyle={styles.formulario}
        keyboardShouldPersistTaps="handled"
        style={styles.llenar}
      >
        <Text style={{ color: theme.textMuted }}>{t(`${k}.descripcion`)}</Text>

        {elegido ? (
          <>
            <Tarjeta>
              <View style={styles.resumen}>
                <Text style={[styles.nombre, { color: theme.text }]}>
                  {`${elegido.nombre} ${elegido.apellidos}`.trim()}
                </Text>
                <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setElegido(null)}>
                  <Text style={[styles.cambiar, { color: theme.link }]}>{t(`${k}.cambiar`)}</Text>
                </Pressable>
              </View>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                {elegido.correo_electronico}
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                {textoConjuntos(elegido.conjuntos_actuales)}
              </Text>
            </Tarjeta>

            <View style={styles.grupo}>
              <Text style={[styles.etiqueta, { color: theme.text }]}>{t(`${k}.localidad`)}</Text>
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
            </View>

            <CampoConjunto
              alAbrir={() => setBuscandoConjunto(true)}
              etiqueta={t(`${k}.conjunto`)}
              sinLocalidad={localidad === SIN_LOCALIDAD}
              texto={conjunto ? conjunto.nombre_conjunto : t(`${k}.buscarConjunto`)}
            />
          </>
        ) : (
          <View style={styles.grupo}>
            <CampoDeTexto
              alCambiar={cambiarBusqueda}
              etiqueta={t(`${k}.buscar`)}
              placeholder={t(`${k}.placeholder`)}
              valor={escrita}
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
            {resultados.map((a) => (
              <Tarjeta
                key={a.id_administrador}
                accesibilidad={`${a.nombre} ${a.apellidos}, ${a.correo_electronico}`}
                alPresionar={() => elegirAdministrador(a)}
              >
                <Text style={{ color: theme.text, fontWeight: "600" }}>
                  {`${a.nombre} ${a.apellidos}`.trim()}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>{a.correo_electronico}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                  {textoConjuntos(a.conjuntos_actuales)}
                </Text>
              </Tarjeta>
            ))}
          </View>
        )}

        {error ? (
          <Text accessibilityRole="alert" style={{ color: theme.error }}>
            {error}
          </Text>
        ) : null}
      </ScrollDeFormulario>

      <View style={[styles.botones, { borderTopColor: theme.border }]}>
        <Boton
          alPresionar={alCancelar}
          deshabilitado={enviando}
          estilo={styles.boton}
          etiqueta={t("common.cancel")}
          variante="secundario"
        />
        <Boton
          alPresionar={pedirConfirmacion}
          cargando={enviando}
          deshabilitado={!elegido || !conjunto}
          estilo={styles.boton}
          etiqueta={t(`${k}.asignar`)}
        />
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
    </>
  );
}

const styles = StyleSheet.create({
  llenar: { flex: 1 },
  formulario: { gap: 16, padding: 16 },
  grupo: { gap: 8 },
  botones: { flexDirection: "row", gap: 12, padding: 16, borderTopWidth: 1 },
  boton: { flex: 1 },
  etiqueta: { fontSize: 14, fontWeight: "600" },
  resumen: { flexDirection: "row", alignItems: "center", gap: 8 },
  nombre: { flex: 1, fontWeight: "600" },
  cambiar: { fontSize: 15, fontWeight: "600" },
});
