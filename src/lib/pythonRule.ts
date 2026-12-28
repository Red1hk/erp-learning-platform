/** Trusted harness and exercise definition. No learner-controlled import, function calls or globals. */
export const starterCode = `def requires_approval(discount, role, threshold):
    # TODO: compare the discount to the threshold.
    # A manager does not need a second approval.
    return False
`
export const solutionCode = `def requires_approval(discount, role, threshold):
    return discount > threshold and role != "manager"
`
export interface RuleCase {
  name: string
  discount: number
  role: 'salesperson' | 'manager'
  threshold: number
  expected: boolean
}
export const ruleCases: readonly RuleCase[] = [
  { name: 'Standard discount', discount: 5, role: 'salesperson', threshold: 10, expected: false },
  { name: 'Exactly at threshold', discount: 10, role: 'salesperson', threshold: 10, expected: false },
  { name: 'Above threshold', discount: 12, role: 'salesperson', threshold: 10, expected: true },
  { name: 'Manager above threshold', discount: 15, role: 'manager', threshold: 10, expected: false },
  { name: 'Zero discount', discount: 0, role: 'salesperson', threshold: 10, expected: false },
  { name: 'Alternative threshold', discount: 9, role: 'salesperson', threshold: 8, expected: true },
]
export type PreviewInput = Pick<RuleCase,'discount'|'role'|'threshold'>
export function makePreviewCase(input: unknown): RuleCase | null {
  if (input === null || typeof input !== 'object') return null
  const {discount, role, threshold} = input as Partial<PreviewInput>
  if (typeof discount !== 'number' || typeof threshold !== 'number' ||
      !Number.isFinite(discount) || !Number.isFinite(threshold) ||
      discount < 0 || discount > 100 || threshold < 0 || threshold > 100 ||
      (role !== 'salesperson' && role !== 'manager')) return null
  return {name:'Quotation preview', discount, role, threshold,
    expected: discount > threshold && role !== 'manager'}
}
export interface RuleResult extends RuleCase { passed: boolean; actual: string }
export type PythonReport =
 | { kind: 'results'; results: RuleResult[] }
 | { kind: 'syntax' | 'unsupported' | 'runtime' | 'timeout' | 'cancelled'; message: string }
export const MAX_SOURCE = 4000

// The grammar is intentionally a small Python subset. The AST is checked by Python itself before
// compiling the accepted code, and it runs with no builtins or untrusted globals. No calls,
// imports, attributes, collections, loops, reflection, decorators, annotations or extra functions.
export const PYTHON_HARNESS = String.raw`
import ast
import json
import re

def run_rule(raw):
    data = json.loads(raw)
    code = data["code"]
    cases = data["cases"]
    def error(kind, message):
        return json.dumps({"kind": kind, "message": message})
    if not isinstance(code, str) or len(code) > 4000:
        return error("unsupported", "Use at most 4,000 characters.")
    try:
        tree = ast.parse(code, filename="<learner>")
    except SyntaxError as exc:
        return error("syntax", str(exc.msg) + " (line " + str(exc.lineno) + ")")
    except (RecursionError, ValueError):
        return error("unsupported", "This code is too complex for the learning sandbox.")
    if len(tree.body) != 1 or type(tree.body[0]) is not ast.FunctionDef:
        return error("unsupported", "Provide exactly one function: requires_approval(discount, role, threshold).")
    fn = tree.body[0]
    args = fn.args
    if (fn.name != "requires_approval" or fn.decorator_list or fn.returns or
        fn.type_comment or getattr(fn, "type_params", []) or args.posonlyargs or
        args.kwonlyargs or args.vararg or args.kwarg or args.defaults or args.kw_defaults or
        [arg.arg for arg in args.args] != ["discount", "role", "threshold"] or
        any(arg.annotation for arg in args.args)):
        return error("unsupported", "Keep the provided function name and three unannotated parameters.")
    allowed = {
        ast.Module, ast.FunctionDef, ast.arguments, ast.arg,
        ast.If, ast.Return, ast.Assign, ast.Pass,
        ast.Name, ast.Load, ast.Store, ast.Constant,
        ast.BoolOp, ast.And, ast.Or, ast.UnaryOp, ast.Not,
        ast.Compare, ast.Eq, ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE,
        ast.IfExp
    }
    nodes = list(ast.walk(tree))
    if len(nodes) > 150:
        return error("unsupported", "Use a smaller rule (at most 150 syntax nodes).")
    for node in nodes:
        if type(node) not in allowed:
            return error("unsupported", type(node).__name__ + " is unavailable. Use comparisons, boolean logic, local assignments, if/else and return.")
        if isinstance(node, ast.Name) and not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,31}", node.id):
            return error("unsupported", "Use simple local variable names.")
        if isinstance(node, ast.Constant) and (type(node.value) not in (bool, int, float, str) or
            (isinstance(node.value, (int, float)) and not -1000 <= node.value <= 1000) or
            (isinstance(node.value, str) and len(node.value) > 64)):
            return error("unsupported", "Use short strings, booleans or numbers between -1000 and 1000.")
        if isinstance(node, ast.Assign) and (node.type_comment or
            not all(isinstance(target, ast.Name) for target in node.targets)):
            return error("unsupported", "Only simple local assignments are supported.")
    scope = {"__builtins__": {}}
    try:
        exec(compile(tree, "<learner>", "exec"), scope, scope)
    except SyntaxError as exc:
        return error("syntax", str(exc.msg) + " (line " + str(exc.lineno) + ")")
    except Exception as exc:
        return error("runtime", type(exc).__name__ + ": " + str(exc))
    results = []
    for case in cases:
        try:
            value = scope["requires_approval"](case["discount"], case["role"], case["threshold"])
            correct_type = type(value) is bool
            actual = str(value) if correct_type else ("Expected bool, got " + type(value).__name__)
            passed = correct_type and value == case["expected"]
        except Exception as exc:
            passed = False
            actual = type(exc).__name__ + ": " + str(exc)
        results.append({**case, "actual": actual, "passed": passed})
    return json.dumps({"kind": "results", "results": results})
run_rule(__request_json)
`
