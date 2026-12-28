# Technical exercise: the discount approval function

This optional exercise is a **pure business-rule customization**, not an Odoo
module, real ORM implementation, standard Odoo feature or production approval
system. The user writes actual Python to implement an illustrative company
policy, then runs six independent records. The functional simulator keeps its
own deterministic policy; running the exercise doesn't overwrite its rule.

The rule receives the discount, role and configurable approval threshold.
It returns a Boolean: only a salesperson above the threshold needs approval;
the threshold itself is permitted. The manager is exempt from a second approval.
The six visible cases cover regular, equality, above-threshold, manager, zero and
alternative-threshold scenarios. A deliberately incomplete starter is graded by
real Python execution, not keyword or source-string matching. Equivalent
conditional logic is accepted. Non-Boolean results and exceptions are shown
per test record; malformed syntax has its own feedback. The learner may reset
or cancel without losing an in-progress browser state. The separate quotation
preview allows arbitrary valid percentages between 0 and 100 and one of two
roles, runs the same learner function in a fresh worker on that one record,
and compares its decision (approval required or allowed to confirm) against
the trusted company policy. This is a policy-only preview, not a complete
confirmation transaction. It doesn't change the grade, mark completion, or
modify the functional scenario.

## Local runtime and packaging

- Exact dependency: `pyodide@314.0.8`, verified with npm and tested with CPython
  3.14.2 inside WebAssembly. npm installs it at **build time only**.
- `node scripts/copy-python-runtime.mjs` checks the pinned package version and
  copies just the core runtime files plus license notices into ignored
  `public/python/`. Run it before Vite development or production build
  (`predev`, `prebuild`). Vite publishes these under the project base.
- Approx. 13.5 MB uncompressed static runtime; fetched lazily only when the
  learner runs a code exercise. No CDN scripts, dynamic pip installs, external
  API or package downloads during the exercise. Browser cache may reuse assets.
- A module Web Worker executes the exercise in a new runtime per run. No
  SharedArrayBuffer or worker thread cross-origin isolation requirement.
  Both cancellation and the 30-second timeout terminate and dispose the worker.
- License texts are copied with the deployment files; upstream license/source
  URLs: [Pyodide 314.0.8](https://github.com/pyodide/pyodide/tree/314.0.8),
  [CPython v3.14.2](https://github.com/python/cpython/tree/v3.14.2).
  See [Pyodide self-hosting](https://pyodide.org/en/stable/usage/downloading-and-deploying.html)
  and [module worker guidance](https://pyodide.org/en/stable/usage/webworker.html).
- For real Odoo implementation concepts, read the
  [Odoo 20.0 ORM documentation](https://www.odoo.com/documentation/20.0/developer/reference/backend/orm.html).

## Deliberate safety boundary

A Web Worker is **not** a general-purpose security sandbox. This lab therefore
does not offer an unrestricted Python REPL. The trusted Python harness uses
CPython's `ast.parse` and rejects all syntax outside a narrowly allowed AST
before compiling learner code. Only one function with the fixed signature is
permitted, with comparisons, boolean operations, simple local assignments,
if/else, conditional expressions, and return. Imports, calls, attributes,
reflection, loops, generators, comprehensions, decorators, functions inside
functions, annotations and other unsupported syntax are rejected. Names,
constant size, source length and AST node count are bounded. The accepted
function receives only small primitives and has empty builtins and no other
globals. The worker is fresh and does not receive saved learner records, secrets,
or any real data. No code from imported progress packages is executed.

These measures constrain the specific exercise language, not the browser or the
entire WASM engine. There is no claim of hardened arbitrary-code isolation;
external dependencies, browser vulnerabilities and resource exhaustion beyond
the timeout remain possible. A future general Python lab requires a separate
security design and additional review. Client-side tests/lesson completion
are self-study checks, not anti-cheating certification; results can be altered
locally by the learner.

## Verification

- Actual Pyodide in Node: 21 behavioral/security grammar and quotation-preview tests (including
  equivalent source, malformed syntax, no imports/calls/attributes/loops,
  wrong returns and per-record errors).
- Worker lifecycle: 5 tests for same-project asset URL, completion disposal,
  forced timeout, cancellation and errors.
- Built standalone Svelte component exercised through Chromium 158 on a
  simulated project-subdirectory static server. Starter 4/6, reference 6/6,
  syntax and unsupported-code feedback, reset, completion callback all observed;
  no external requests were observed. A second browser run confirmed an incorrect
  starter preview, custom 21%/20% salesperson requiring approval, manager exemption,
  validating invalid 101% input, no preview completion, and unchanged 6/6 grading;
  no external requests were observed. The actual integrated app browser test
  is the final integration gate.
- Svelte type check of standalone component: 0 errors/warnings.
- This is not verification against a real Odoo 20.0 installation.
