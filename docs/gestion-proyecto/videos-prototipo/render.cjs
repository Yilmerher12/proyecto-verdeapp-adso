// ¿Qué? Genera el video: línea de tiempo con los tiempos de la voz (+20 %), sonidos y cuadros.
// Uso: node render.cjs [segundo_de_prueba ...] [--solo-audio]
//   con segundos: solo capturas de esos instantes en trabajo/. Con --solo-audio: arma la mezcla de audio sin generar el video.
const path = require("path"), fs = require("fs"), { execFileSync } = require("child_process"), { pathToFileURL } = require("url");
const { chromium } = require(path.join(__dirname, "..", "..", "..", "e2e", "node_modules", "@playwright", "test"));
const TRAB = path.join(__dirname, "trabajo");
const soloAudio = process.argv.includes("--solo-audio");
const pruebas = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number), FPS = 30, ANTES = 0.3, DESPUES = 0.35;
const tiempos = JSON.parse(fs.readFileSync(path.join(TRAB, "tiempos.json"), "utf-8"));
const palabras = JSON.parse(fs.readFileSync(path.join(TRAB, "palabras.json"), "utf-8"));
const duraciones = tiempos.map((d) => d + ANTES + DESPUES);
const inicios = duraciones.map((_, i) => duraciones.slice(0, i).reduce((a, b) => a + b, 0));
const total = duraciones.reduce((a, b) => a + b, 0);
const TL = { inicios, duraciones, total, antes: ANTES, palabras };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.addInitScript((tl) => { window.TIMELINE = tl; }, TL);
  await page.goto(pathToFileURL(path.join(__dirname, "video.html")).href);
  if (pruebas.length) {
    for (const t of pruebas) { await page.evaluate((x) => window.render(x), t); await page.screenshot({ path: path.join(TRAB, `prueba_${String(t).replace(".", "_")}.png`) }); }
    await browser.close(); return;
  }
  fs.writeFileSync(path.join(TRAB, "timeline.json"), JSON.stringify({ inicios, total, antes: ANTES }));
  fs.writeFileSync(path.join(TRAB, "sonidos.json"), JSON.stringify(await page.evaluate(() => window.SONIDOS())));
  if (soloAudio) {
    await browser.close();
    execFileSync(process.env.PYTHON || "python", [path.join(__dirname, "audio_mix.py")], { stdio: "inherit" });
    return;
  }
  const salida = path.join(TRAB, "cuadros");
  fs.rmSync(salida, { recursive: true, force: true }); fs.mkdirSync(salida);
  const n = Math.ceil(total * FPS);
  for (let i = 0; i < n; i++) { await page.evaluate((t) => window.render(t), i / FPS); await page.screenshot({ path: path.join(salida, `f${String(i).padStart(5, "0")}.png`) }); }
  await browser.close();
  execFileSync(process.env.PYTHON || "python", [path.join(__dirname, "audio_mix.py")], { stdio: "inherit" });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(salida, "f%05d.png"), "-i", path.join(TRAB, "mezcla.wav"),
    "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-t", String(total), "-movflags", "+faststart", path.join(TRAB, "video.mp4")]);
  console.log("listo", total.toFixed(1), "s");
})();
