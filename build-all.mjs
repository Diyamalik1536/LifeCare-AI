import { execSync } from "node:child_process";
import { cpSync, rmSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const apps = [
  { folder: "Role", output: "" },
  { folder: "Patient2", output: "patient" },
  { folder: "Doctor", output: "doctor" },
  { folder: "Donor", output: "donor" },
];

const root = process.cwd();
const outputDir = resolve(root, "dist");

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });

for (const app of apps) {
  console.log(`\nBuilding ${app.folder}...`);

  const appDir = resolve(root, app.folder);

  execSync("npm ci", {
    cwd: appDir,
    stdio: "inherit",
  });

  execSync("npm run build", {
    cwd: appDir,
    stdio: "inherit",
  });

  cpSync(
    resolve(appDir, "dist"),
    resolve(outputDir, app.output),
    { recursive: true }
  );
}

console.log("\nLifeCare AI combined build successful!");