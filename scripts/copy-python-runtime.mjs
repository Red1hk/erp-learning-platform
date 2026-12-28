import { readFile, copyFile, mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const src = dirname(require.resolve('pyodide/package.json'))
const version = JSON.parse(await readFile(join(src, 'package.json'), 'utf8')).version
if (version !== '314.0.8') throw new Error(`Unsupported Pyodide runtime version: ${version}`)
const dst = fileURLToPath(new URL('../public/python/', import.meta.url))
await mkdir(dst, { recursive: true })
// Only Python's core runtime, no wheels or network-installed packages.
const files = ['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','pyodide-lock.json','python_stdlib.zip']
await Promise.all(files.map(name => copyFile(join(src, name), join(dst, name))))
await Promise.all(['Pyodide-314.0.8-LICENSE.txt', 'CPython-3.14.2-LICENSE.txt'].map(name => copyFile(fileURLToPath(new URL('../docs/licenses/' + name, import.meta.url)), join(dst, name))))
await writeFile(join(dst, 'NOTICE.txt'), 'Pyodide 314.0.8 (MPL-2.0); upstream source: https://github.com/pyodide/pyodide/tree/314.0.8. CPython 3.14.2 source: https://github.com/python/cpython/tree/v3.14.2. License texts included here. No changes to upstream runtime files.\n')
console.log(`Bundled ${files.length} local Pyodide core runtime files (${version})`)
