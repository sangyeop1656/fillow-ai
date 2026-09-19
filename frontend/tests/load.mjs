import { readFileSync } from "node:fs"
import { resolve, dirname } from "node:path"
import ts from "typescript"

export function load(relative) {
  const filename = resolve(import.meta.dirname, relative)
  const output = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const exports = {}
  new Function("exports", "require", output)(exports, (name) => load(resolve(dirname(filename), `${name}.ts`)))
  return exports
}
