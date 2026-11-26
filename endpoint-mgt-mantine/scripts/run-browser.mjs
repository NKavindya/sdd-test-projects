/*
 * Copyright (C) 2026 - 2026 Entgra (Pvt) Ltd, Inc - All Rights Reserved.
 *
 * Unauthorised copying/redistribution of this file, via any medium is strictly prohibited.
 *
 * Licensed under the Entgra Commercial License, Version 1.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *       https://entgra.io/licenses/entgra-commercial/1.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import ts from "typescript";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
const name = process.argv[2];
if (!name || !/^[-a-zA-Z0-9_]+$/.test(name))
  throw new Error("A browser suite name is required");
const source = path.resolve("tests", name + ".browser.ts");
const output = path.resolve("tests/.compiled", name + ".browser.mjs");
const result = ts.transpileModule(await fs.readFile(source, "utf8"), {
  fileName: source,
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
    inlineSourceMap: true,
    sourceRoot: path.dirname(source) + path.sep,
    inlineSources: true,
  },
});
await fs.mkdir(path.dirname(output), { recursive: true });
await fs.writeFile(output, result.outputText);
await import(pathToFileURL(output).href);
