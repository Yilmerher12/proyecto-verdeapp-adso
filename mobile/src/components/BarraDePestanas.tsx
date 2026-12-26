import type { ReactNode } from "react";
import { Tabs, useIsFocused } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EncabezadoAcciones } from "@/components/EncabezadoAcciones";
import { Medidas } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import type { Boton } from "@/navegacion/barras";
import { ChevronLeft } from "lucide-react-native";

// ¿Qué? Barra de pestañas de abajo con los botones que se le pasen, con los colores del tema.
// ¿Para qué? Las cuatro carpetas de rol (residente, reciclador, admin-conjunto, admin-sistema) dibujan la
//           misma barra con distintos botones; así el aspecto se cambia en un solo lugar.
// ¿Impacto? Íconos de 28 y etiqueta siempre visible; la opción activa va en negrita y con el color de acento, así que no se
//           distingue solo por el color (rediseño #847, sección 9.3, issue #859). Sin línea arriba: la barra se separa por su color.
//           Lleva el encabezado de cada pantalla con su título, la campana y la foto (EncabezadoAcciones). `internas` son
//           pantallas de la misma carpeta que no llevan botón en la barra (por ejemplo Desempeño, que se abre desde la
//           tarjeta «Mi conjunto»): se pueden abrir, pero no se ven abajo.
//           Se esconden con `tabBarButton: () => null` y no con `href: null`: en Expo Router 58 una pestaña con `href: null`
//           queda «oculta» y no se puede navegar a ella (redirige). Llevan una flecha de volver en el encabezado (44 px)
//           que regresa a donde estaba la persona, igual que el botón atrás de Android. `insignias` pone un número sobre el ícono de un
//           botón (por ruta), como las solicitudes pendientes del Administrador del Sistema; con 0 o sin dato no se dibuja nada.
//           Las `internas` hacen dos cosas más (issue #824): (1) `tabBarItemStyle: { display: "none" }` quita su hueco de la
//           barra; sin eso cada pantalla interna reservaba un espacio vacío y los botones quedaban juntos a la izquierda con
//           los nombres cortados. (2) `SoloEnFoco` dibuja su contenido solo mientras la pantalla está a la vista; una pestaña
//           nunca se cierra sola, así que sin esto el formulario conservaba lo escrito, el modal de confirmación y el
//           «enviando» de la vez anterior. Al salir se desmonta y al volver arranca limpia.

// ¿Qué? Dibuja a sus hijos solo mientras la pantalla tiene el foco.
// ¿Para qué? Que cada pantalla interna empiece desde cero cada vez que se abre.
// ¿Impacto? Al perder el foco la pantalla se desmonta y su estado (campos, errores, modal) se pierde a propósito;
//           al volver se cargan de nuevo los datos del servidor.
function SoloEnFoco({ children }: { children: ReactNode }) {
  const enFoco = useIsFocused();
  return enFoco ? children : null;
}

// ¿Qué? Las pantallas internas donde se llena un formulario: no muestran la barra de abajo, la campana ni la foto.
// ¿Para qué? Cualquiera de esos botones saca del formulario y lo escrito se pierde sin preguntar (issue #915).
// ¿Impacto? Solo se sale con «Cancelar», la flecha o el botón atrás. Un formulario nuevo se anota aquí.
const FORMULARIOS = new Set([
  "asignar-conjunto",
  "auditar",
  "editar-comunicado",
  "editar-conjunto",
  "editar-novedad",
  "editar-punto",
  "invitar-administrador",
  "invitar-reciclador",
  "nueva-novedad",
  "nuevo-comunicado",
  "nuevo-punto",
  "nuevo-tema-agenda",
  "solicitar-otro-conjunto",
  "solicitud-soporte",
]);

// ¿Qué? Sin la barra, deja libre abajo el espacio de los gestos o botones del teléfono, que antes cubría la barra.
function SinBarra({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingBottom: bottom, backgroundColor: theme.card }}>{children}</View>
  );
}

export function BarraDePestanas({
  botones,
  internas = [],
  insignias = {},
}: {
  botones: Boton[];
  internas?: { ruta: string; texto: string }[];
  insignias?: Record<string, number | null | undefined>;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      // ¿Qué? «Atrás» vuelve a la pantalla de donde se vino. Por defecto una barra de pestañas vuelve a la primera (el Inicio).
      // ¿Para qué? Las pantallas internas (detalle de un comunicado, editar, invitar...) se abren desde otra pantalla de la misma
      //           barra: con el valor por defecto, cerrar el detalle de un comunicado llevaba al Inicio y no a la lista.
      // ¿Impacto? Aplica a los cuatro roles. Una pestaña elegida desde la barra de abajo sigue abriendo esa pestaña.
      backBehavior="history"
      // ¿Qué? Envuelve solo las pantallas internas en `SoloEnFoco`; los botones de la barra siguen montados.
      // ¿Para qué? Un botón de la barra conserva su lista y su posición al ir y volver; una pantalla interna no.
      screenLayout={({ route, children }) => {
        if (!internas.some((interna) => interna.ruta === route.name)) return children;
        const contenido = <SoloEnFoco>{children}</SoloEnFoco>;
        return FORMULARIOS.has(route.name) ? <SinBarra>{contenido}</SinBarra> : contenido;
      }}
      screenOptions={{
        headerStyle: { backgroundColor: theme.card },
        headerTintColor: theme.text,
        headerRight: () => <EncabezadoAcciones />,
        sceneStyle: { backgroundColor: theme.inset },
        // ¿Qué? Cambio de pestaña sin animación. Se probó `"fade"` (issue #860) y dejaba ver, mientras duraba el desvanecido, un rectángulo gris
        //       con borde donde va el encabezado: cada pantalla trae su propio encabezado y al mezclarse dos se transparentaban.
        // ¿Impacto? Para animarlo hay que sacar el encabezado de la escena; mientras tanto el contenido de las pestañas internas ya se desvanece.
        animation: "none",
        tabBarStyle: { backgroundColor: theme.card, borderTopWidth: 0, elevation: 0 },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.textMuted,
      }}
    >
      {botones.map((boton, indice) => (
        <Tabs.Screen
          key={boton.ruta}
          name={boton.ruta}
          options={{
            title: t(boton.texto),
            // ¿Qué? La etiqueta de lectura que la librería pone sola cuando `tabBarLabel` es texto («Inicio, tab, 1 of 4», solo en iPhone).
            // ¿Para qué? Con una etiqueta propia (negrita en la activa) la librería ya no la calcula; se repite aquí para no cambiar lo que lee VoiceOver.
            tabBarAccessibilityLabel:
              process.env.EXPO_OS === "ios"
                ? `${t(boton.texto)}, tab, ${indice + 1} of ${botones.length}`
                : undefined,
            tabBarBadge: insignias[boton.ruta] ? insignias[boton.ruta]! : undefined,
            // Con cinco botones «Comunicados» no cabía y salía cortado: la letra se achica lo justo para que entre.
            tabBarLabel: ({ color, focused, children }) => (
              <Text
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                numberOfLines={1}
                style={{
                  alignSelf: "stretch",
                  textAlign: "center",
                  color,
                  fontSize: 12,
                  fontWeight: focused ? "700" : "400",
                }}
              >
                {children}
              </Text>
            ),
            tabBarIcon: ({ color }) => <boton.icono color={color} size={Medidas.iconoBarra} />,
          }}
        />
      ))}
      {internas.map((interna) => (
        <Tabs.Screen
          key={interna.ruta}
          name={interna.ruta}
          options={({ navigation }) => ({
            tabBarButton: () => null,
            tabBarItemStyle: { display: "none" },
            ...(FORMULARIOS.has(interna.ruta)
              ? { tabBarStyle: { display: "none" }, headerRight: () => null }
              : {}),
            title: t(interna.texto),
            headerLeft: () => (
              <Pressable
                accessibilityLabel={t("common.back")}
                accessibilityRole="button"
                onPress={() => navigation.goBack()}
                style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
              >
                <ChevronLeft color={theme.text} size={22} />
              </Pressable>
            ),
          })}
        />
      ))}
    </Tabs>
  );
}
