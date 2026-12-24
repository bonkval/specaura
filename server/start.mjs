import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
process.env.TSX_TSCONFIG_PATH = "server/tsconfig.json";
const children = [];
function start(args, program = process.execPath) {
  const child = spawn(program, args, { stdio: "inherit" });
  children.push(child);
  child.once("exit", (code) => {
    if (!stopping) {
      stop();
      process.exitCode = code ?? 1;
    }
  });
}
let stopping = false;
function stop() {
  stopping = true;
  for (const child of children) child.kill();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
start(["--env-file=.env", "--import", "tsx", "server/main.ts"]);
// Start the proxy once Nest can serve requests.
for (let attempt = 0; attempt < 60 && !stopping; attempt++) {
  try {
    const health = await fetch("http://127.0.0.1:3100/api/catalog", {
      signal: AbortSignal.timeout(1500),
    });
    await health.arrayBuffer();
    if (health.ok) break;
  } catch {}
  if (attempt === 59) {
    stop();
    throw Error(
      "Clinic API failed to start. Check PostgreSQL and run npm run db.",
    );
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}
if (stopping) process.exit(1);
start(["-S", "127.0.0.1:5183", "-t", "public", "laravel/router.php"], "php");
start(["node_modules/vite/bin/vite.js", "--config", "capture/vite.config.ts"]);
const python =
  process.platform === "win32"
    ? "recommender/.venv/Scripts/python.exe"
    : "recommender/.venv/bin/python";
if (existsSync(python))
  start(
    [
      "-m",
      "uvicorn",
      "recommender.main:app",
      "--host",
      "127.0.0.1",
      "--port",
      "8100",
    ],
    python,
  );
