import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const local = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", ".toolchain", "ms-playwright");
if (!process.env.PLAYWRIGHT_BROWSERS_PATH && fs.existsSync(local)) {
  process.env.PLAYWRIGHT_BROWSERS_PATH = local;
}
