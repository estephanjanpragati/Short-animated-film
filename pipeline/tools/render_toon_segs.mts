// Renders each toon segment of birthright/toon.ts, one at a time, concurrency 1 (higher concurrency glitches under swangle).
// usage: npx tsx pipeline/tools/render_toon_segs.mts [file ...]   (default: all missing)
import { SEGS, PAD, srcLen } from "/home/user/short-animated-film/src/videos/birthright/toon.ts";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const want = process.argv.slice(2);
for (const s of SEGS) {
  const out = `/home/user/short-animated-film/public/bt/${s.file}.mp4`;
  if (want.length ? !want.includes(s.file) : fs.existsSync(out)) continue;
  const from = Math.max(0, s.src - PAD), to = s.src - PAD + srcLen(s) - 1;
  const t0 = Date.now();
  execFileSync("npx", ["remotion", "render", "src/index.ts", s.comp, out, `--frames=${from}-${to}`, `--props={"clean":true}`, "--gl=swangle",
    "--browser-executable=/opt/pw-browsers/chromium", "--codec=h264", "--crf=16", "--muted", "--timeout=600000", "--concurrency=1", "--log=error"],
    { cwd: "/home/user/short-animated-film", env: { ...process.env, TMPDIR: "/home/user/work/tmp" }, stdio: "inherit" });
  console.log(`done ${s.file} ${s.comp} ${from}-${to} (${to - from + 1} f) in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
console.log("ALLDONE");
