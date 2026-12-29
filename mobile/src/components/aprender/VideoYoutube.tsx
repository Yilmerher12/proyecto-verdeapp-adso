// ¿Qué? El video de YouTube de la lección, reproducido dentro de la pantalla.
// ¿Para qué? Ver el video sin salir de la app.
// ¿Impacto? YouTube rechaza un reproductor sin `Referer` (error 153): por eso el HTML lleva una dirección base.
//           Cualquier otra página que intente abrirse dentro se bloquea.
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { enlaceDeVideo } from "@/api/youtube";
import { Radios } from "@/constants/theme";

const ORIGEN = "https://com.verdeapp.mobile";

export function VideoYoutube({ url, titulo }: { url: string; titulo: string }) {
  const id = enlaceDeVideo(url)?.split("v=")[1];
  if (!id) return null;
  const html = `<meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{border:0;width:100%;height:100%}</style><iframe src="https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
  return (
    <View accessibilityLabel={titulo} style={styles.marco}>
      <WebView
        allowsFullscreenVideo
        allowsInlineMediaPlayback
        onShouldStartLoadWithRequest={({ url: destino }) =>
          destino.startsWith(ORIGEN) ||
          destino.startsWith("https://www.youtube-nocookie.com/embed/") ||
          destino === "about:blank"
        }
        source={{ html, baseUrl: ORIGEN }}
        style={styles.video}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { aspectRatio: 16 / 9, borderRadius: Radios.tarjeta, overflow: "hidden" },
  video: { backgroundColor: "#000000" },
});
