const path = require("node:path");
const { spawn } = require("node:child_process");
const { loadEnvConfig } = require("@next/env");

const [command, ...args] = process.argv.slice(2);
const app = path.resolve(__dirname, "..");
const root = path.dirname(app);
const mode = command === "dev" ? "development" : "production";

process.env.NODE_ENV ||= mode;
loadEnvConfig(root, mode === "development");

// Let Next load frontend-level files while keeping the repository environment.
const env = { ...process.env };
delete env.__NEXT_PROCESSED_ENV;

const next = spawn(
  process.execPath,
  [require.resolve("next/dist/bin/next"), command, app, ...args],
  { cwd: root, env, stdio: "inherit" },
);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => next.kill(signal));
}
next.on("error", (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
next.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
});
