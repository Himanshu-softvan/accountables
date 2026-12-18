import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import prettier from "prettier";

const uv = process.platform === "win32" ? "uv.exe" : "uv";

function run(command, args) {
  execFileSync(command, args, {
    cwd: process.cwd(),
    stdio: "inherit",
  });
}

async function formatWithPrettier(file) {
  const source = await readFile(file, "utf8");
  const config = await prettier.resolveConfig(file);
  const formatted = await prettier.format(source, {
    ...config,
    filepath: file,
  });
  await writeFile(file, formatted, "utf8");
}

const staged = execFileSync(
  "git",
  ["diff", "--cached", "--name-only", "--diff-filter=ACMR"],
  { cwd: process.cwd(), encoding: "utf8" },
)
  .split(/\r?\n/)
  .filter(Boolean);

const prettierFiles = staged.filter((file) =>
  /\.(ts|tsx|js|jsx|json|css|html|md|yaml|yml)$/.test(file),
);
if (prettierFiles.length > 0) {
  await Promise.all(prettierFiles.map(formatWithPrettier));
}

const pythonFiles = staged
  .filter((file) => /^backend\/.*\.py$/.test(file))
  .map((file) => file.slice("backend/".length));
if (pythonFiles.length > 0) {
  run(uv, [
    "run",
    "--directory",
    "backend",
    "ruff",
    "format",
    ...pythonFiles,
  ]);
}

if (staged.length > 0) {
  run("git", ["add", "--", ...staged]);
}

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  throw new Error("The pre-commit hook must run through npm.");
}
run(process.execPath, [npmCli, "run", "check:precommit"]);
