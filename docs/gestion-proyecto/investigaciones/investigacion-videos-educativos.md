# Investigación — Videos animados para el contenido educativo

**Issue:** (el número lo agrega quien crea la tarjeta) · **Fecha:** 2026-12-06 · **Estado:** prototipo hecho y revisado con el equipo. Es una investigación: no cambia la aplicación. El código del prototipo vive en [`videos-prototipo/`](../prototipos/videos-prototipo/) como referencia.

---

## 1. Pregunta y respuesta corta

| Pregunta | Respuesta |
| --- | --- |
| ¿Se pueden hacer videos animados para los módulos educativos sin grabar a una persona? | **Sí.** Se hizo un prototipo completo del módulo «Bolsa blanca: ¿qué se recicla de verdad?» (1:17, con voz, sonidos y animación). |
| ¿Cómo se hace? | La animación se escribe como código (una página HTML que dibuja el cuadro de cualquier instante), se fotografía cuadro por cuadro con Playwright y se une con la voz y los sonidos usando ffmpeg. |
| ¿Qué voz se usa? | La de Microsoft por medio de la librería `edge-tts`: voz `es-CO-SalomeNeural` (colombiana), un 20 % más rápida. El equipo la prefirió sobre Piper (voz local). |
| ¿Está listo para publicar? | **No.** Falta un guion mejor: el texto del módulo, leído en voz alta, «deja mucho en el aire» y no explica tan bien. El proceso técnico sí quedó probado. |
| ¿Dónde se guardan los videos? | Fuera del repositorio. Se suben a YouTube y se enlazan con el campo `url_video` que ya existe en el contenido educativo. En el repo quedan los guiones y el código. |

---

## 2. Por qué esta vía

El equipo eligió «animación escrita como código» por **calidad y control**: cada cuadro se calcula por programa, así que el resultado se repite igual cada vez y un cambio (un texto, un color, un tiempo) se corrige tocando una línea y volviendo a generar. No depende de que alguien se grabe ni de un editor de video con interfaz.

Lo que cuesta a cambio: cada módulo necesita que alguien escriba su animación. No se genera sola a partir del texto.

---

## 3. Cómo funciona

1. **Guion** (`guion.json`): una línea de texto por escena.
2. **Voz** (`gen_voz.py`): `edge-tts` convierte cada línea en un audio MP3 y entrega además el segundo exacto en que se dice cada palabra.
3. **Línea de tiempo** (`render.cjs`): cada escena dura lo que dura su audio, más 0,3 s de silencio antes y 0,35 s después.
4. **Animación** (`video.html`): una página que recibe un instante `t` y dibuja ese cuadro. Una tabla (`CUE`) dice en qué palabra entra cada objeto; así «cuadernos» aparece cuando la voz dice «cuadernos».
5. **Cuadros**: Playwright (el mismo de `e2e/`) pide el cuadro de cada 1/30 de segundo y lo guarda como imagen (unas 2 300 imágenes de 1920×1080).
6. **Sonidos** (`audio_mix.py`): se crean por código (no hay archivos de terceros, así que no hay derechos de autor): un «whoosh» al cambiar de escena, un «pop» cuando aparece un objeto, un «ding» en los ✓ y las notas, un «bu-bup» de error en cada ✗ y una campanita al mostrar VerdeApp. La voz y los sonidos se mezclan en una sola pista.
7. **Video**: ffmpeg junta cuadros y audio en un MP4 (H.264, 30 cuadros por segundo).

---

## 4. Las dos voces comparadas

Se generó el mismo video con dos voces y el equipo escogió.

| | Microsoft (`edge-tts`) | Piper |
| --- | --- | --- |
| Voz usada | `es-CO-SalomeNeural` (Colombia) | `es_MX-ald-medium` (México) |
| Dónde corre | En un servicio de Microsoft (necesita internet) | En el computador, sin internet |
| Duración a velocidad normal | 1:38 | 1:23 |
| Licencias leídas | La librería es de uso libre, pero el servicio al que llama **no es una API oficial** | Librería `piper-tts` bajo GPL-3.0; la voz sale de un conjunto de datos de dominio público (Unlicense) sobre un modelo base CC0 |
| Resultado | **Elegida por el equipo** | Descartada por ahora |

El equipo aceptó el riesgo de depender de la voz de Microsoft «por ahora».

---

## 5. Lo que aprendimos

- **A velocidad normal el video aburre.** La voz se genera un 20 % más rápida desde el principio (`rate="+20%"`), no se acelera el video después, porque así la voz sigue sonando natural.
- **Las pausas largas se sienten lentas.** Se bajaron de 0,9 s a 0,65 s entre escenas.
- **Sincronizar por palabra se ve mucho más profesional** que repartir los objetos a ojo a lo largo de la voz.
- **Los sonidos hacen que se sienta dinámico**, pero tienen que caer exactamente con la animación: por eso los sonidos y la animación leen la misma tabla de momentos (`CUE`).
- **El texto de un módulo no es un guion.** Escrito para leerse, no suena bien dicho en voz alta. El video necesita su propio guion, más charlado y que explique mejor.
- **Todo lo del cierre se alinea al centro** (error visto en la primera versión: el logo estaba centrado y el resto pegado a un lado).

---

## 6. Riesgos y límites

- **`edge-tts` no es oficial.** Usa el mismo servicio que el navegador Edge para leer en voz alta; Microsoft puede cortarlo, limitarlo o cambiarlo sin aviso. La salida oficial es **Azure Speech**, con las mismas voces y un plan gratuito (se mencionó un tope de 500 000 caracteres al mes, **sin confirmarlo en su página de precios**: verificarlo antes de decidir), pero pide crear una cuenta.
- **Qué se verificó y qué no.** Se revisó que el video y el audio miden lo mismo y se miraron cuadros sueltos de cada escena; el equipo vio el resultado final. No se midió automáticamente el volumen de los sonidos frente a la voz.
- **Cada módulo exige trabajo manual**: la animación y la tabla de momentos (`CUE`) están hechas a mano para el módulo de la bolsa blanca.
- **La fuente de los datos del video** (Guía Nacional de separación de residuos sólidos y Resolución 2184 de 2019) viene del contenido del módulo; este prototipo no verificó de nuevo las cifras (100 % del vidrio, 3 horas de televisor) contra la fuente. Hacerlo antes de publicar.

---

## 7. Pendientes (sin issue nuevo: se resuelven al retomar el tema)

1. **Un guion por módulo**, escrito en tono de charla, que explique mejor que el texto del módulo y que el equipo apruebe **antes** de generar el video.
2. **Decidir quién escribe y quién aprueba** cada guion.
3. **Decidir si los guiones viven en el repositorio** (por ejemplo, en esta misma carpeta, una por módulo) o en el tablero.
4. **Subir el video a YouTube** y enlazarlo con `url_video`; hoy ningún módulo trae ese enlace desde este prototipo.
5. **Decidir qué pasa si `edge-tts` deja de funcionar** (pasar a Azure Speech o a Piper).
6. Posible uso más adelante: grabaciones automáticas de la propia app con Playwright para tutoriales de uso. No se probó.

---

## 8. Cómo repetirlo

Está en [`videos-prototipo/README.md`](../prototipos/videos-prototipo/README.md): comandos, requisitos y qué cambiar para un módulo nuevo.
