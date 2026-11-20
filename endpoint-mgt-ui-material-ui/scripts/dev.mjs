import { existsSync } from "node:fs";
import { spawn } from "node:child_process";

// Load local settings before creating the Vite Node process. NODE_EXTRA_CA_CERTS
// must be present at process startup, before Node initializes certificate trust.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const child = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit", env: process.env },
);
child.on("error", () => {
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
