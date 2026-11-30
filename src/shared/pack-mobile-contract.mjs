import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const destination = resolve(process.argv[2] ?? ".");
mkdirSync(destination, { recursive: true });
const source = mkdtempSync(join(tmpdir(), "menote-mobile-contract-"));
try {
  const files = [
    "contracts/auth.ts", "contracts/mobile.ts", "contracts/sync.ts",
    "types/item.ts", "types/identity.ts", "types/settings.ts", "storage/contentSchema.ts", "memoTags.ts", "itemTitle.ts",
  ];
  for (const file of files) {
    const target = join(source, file);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(new URL(`src/${file}`, import.meta.url), target);
  }
  writeFileSync(join(source, "package.json"), JSON.stringify({
    name: "@menote/mobile-contract",
    version: "1.2.1",
    type: "module",
    main: "./contracts/mobile.ts",
    types: "./contracts/mobile.ts",
    files,
  }));
  const args = ["pack", "--ignore-scripts", "--pack-destination", destination];
  const windows = process.platform === "win32";
  if (windows) args.unshift(join(dirname(process.execPath), "node_modules/npm/bin/npm-cli.js"));
  const result = spawnSync(windows ? process.execPath : "npm", args, {
    cwd: source, stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Could not pack the mobile contract");
} finally {
  rmSync(source, { recursive: true, force: true });
}
