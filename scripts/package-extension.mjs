import {
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { zipSync } from "fflate";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, "..");
const distDirectory = path.join(projectRoot, "dist");
const manifestPath = path.join(distDirectory, "manifest.json");
const packagePath = path.join(projectRoot, "package.json");
const artifactsDirectory = path.join(projectRoot, "artifacts");

async function readJson(filePath, label) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new Error(`Could not read ${label} at ${filePath}.`, {
      cause: error,
    });
  }
}

async function assertDirectory(directoryPath) {
  try {
    const directory = await stat(directoryPath);
    if (!directory.isDirectory()) throw new Error("Path is not a directory.");
  } catch (error) {
    throw new Error(
      `The dist directory is missing. Run "npm run build" before packaging.`,
      { cause: error },
    );
  }
}

function safeFilePart(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
}

async function collectFiles(directory, relativeDirectory = "") {
  const files = {};
  const entries = await readdir(directory, { withFileTypes: true });
  entries.sort((left, right) => left.name.localeCompare(right.name));

  for (const entry of entries) {
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      Object.assign(files, await collectFiles(absolutePath, relativePath));
    } else if (entry.isFile()) {
      files[relativePath] = new Uint8Array(await readFile(absolutePath));
    } else {
      throw new Error(`Unsupported file in dist: ${relativePath}`);
    }
  }

  return files;
}

async function createZip(sourceDirectory, outputPath) {
  const files = await collectFiles(sourceDirectory);
  if (!("manifest.json" in files)) {
    throw new Error("The ZIP would not contain manifest.json at its root.");
  }

  const zipContents = zipSync(files, { level: 9 });
  await rm(outputPath, { force: true });
  await writeFile(outputPath, zipContents, { flag: "wx" });
}

async function packageExtension() {
  await assertDirectory(distDirectory);

  const [manifest, packageJson] = await Promise.all([
    readJson(manifestPath, "the built extension manifest"),
    readJson(packagePath, "package.json"),
  ]);

  if (manifest.manifest_version !== 3) {
    throw new Error("The built extension must use Manifest V3.");
  }
  if (typeof manifest.version !== "string" || !manifest.version) {
    throw new Error("The built extension manifest does not contain a version.");
  }

  const projectName = safeFilePart(packageJson.name ?? manifest.name);
  if (!projectName) throw new Error("Could not determine the package name.");

  await mkdir(artifactsDirectory, { recursive: true });
  const fileName = `${projectName}-v${safeFilePart(manifest.version)}.zip`;
  const outputPath = path.join(artifactsDirectory, fileName);

  await createZip(distDirectory, outputPath);

  const archiveStats = await stat(outputPath);
  const relativeOutput = path.relative(projectRoot, outputPath);
  console.log(
    `Created ${relativeOutput} (${(archiveStats.size / 1024).toFixed(1)} KB).`,
  );
  console.log(
    "The contents of dist are at the ZIP root and ready for Chrome Web Store upload.",
  );
}

packageExtension().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
