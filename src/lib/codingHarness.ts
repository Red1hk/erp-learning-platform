/**
 * Trusted interpreter harness: a single fixed-signature, pure Python boolean
 * function. No calls, imports, loops, attributes, collections, reflection,
 * globals, decorators, arbitrary evaluation or external execution. Subtraction
 * is permitted for the bounded numeric inventory exercise; no concatenation or
 * multiplication capable of expanding memory. Worker lifecycle adds a timeout.
 */
export const CODING_HARNESS = String.raw`
import ast
import json
import re

def run_coding_rule(raw):
    data = json.loads(raw)
    code = data["code"]
    cases = data["cases"]
    function_name = data["functionName"]
    parameters = data["parameters"]
    def error(kind, message):
        return json.dumps({"kind":kind, "message":message[:500]})
    if not isinstance(code, str) or len(code) > 4000:
        return error("unsupported", "Use at most 4,000 characters.")
    try:
        tree = ast.parse(code, filename="<learner>")
    except SyntaxError as exc:
        return error("syntax", str(exc.msg) + " (line " + str(exc.lineno) + ")")
    except (RecursionError, ValueError):
        return error("unsupported", "This code is too complex for the learning sandbox.")
    if len(tree.body) != 1 or type(tree.body[0]) is not ast.FunctionDef:
        return error("unsupported", "Provide exactly one function: " + function_name + "(" + ", ".join(parameters) + ").")
    fn = tree.body[0]
    args = fn.args
    if (fn.name != function_name or fn.decorator_list or fn.returns or fn.type_comment or
        getattr(fn, "type_params", []) or args.posonlyargs or args.kwonlyargs or args.vararg or args.kwarg or
        args.defaults or args.kw_defaults or [arg.arg for arg in args.args] != parameters or
        any(arg.annotation for arg in args.args)):
        return error("unsupported", "Keep the provided function name and unannotated parameters.")
    allowed = {
        ast.Module, ast.FunctionDef, ast.arguments, ast.arg,
        ast.If, ast.Return, ast.Assign, ast.Pass,
        ast.Name, ast.Load, ast.Store, ast.Constant,
        ast.BoolOp, ast.And, ast.Or, ast.UnaryOp, ast.Not,
        ast.Compare, ast.Eq, ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE,
        ast.IfExp, ast.BinOp, ast.Sub
    }
    nodes = list(ast.walk(tree))
    if len(nodes) > 150:
        return error("unsupported", "Use a smaller rule (at most 150 syntax nodes).")
    for node in nodes:
        if type(node) is ast.FunctionDef and node is not fn:
            return error("unsupported", "Provide exactly one function; nested functions are unavailable.")
        if type(node) not in allowed:
            return error("unsupported", type(node).__name__ + " is unavailable. Use comparisons, subtraction, boolean logic, local assignments, if/else and return.")
        if isinstance(node, ast.Name) and not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,31}", node.id):
            return error("unsupported", "Use simple local variable names.")
        if isinstance(node, ast.Constant) and (
            type(node.value) not in (bool, int, float, str) or
            (isinstance(node.value, (int,float)) and not -1000 <= node.value <= 1000) or
            (isinstance(node.value, str) and len(node.value) > 64)):
            return error("unsupported", "Use short strings, booleans or numbers between -1000 and 1000.")
        if isinstance(node, ast.Assign) and (
            node.type_comment or not all(isinstance(target, ast.Name) for target in node.targets)):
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
            value = scope[function_name](*case["inputs"])
            valid = type(value) is bool
            actual = str(value) if valid else "Expected bool, got " + type(value).__name__
            passed = valid and value == case["expected"]
            results.append({**case, "actual": actual, "value":value if valid else None, "passed":passed})
        except Exception as exc:
            results.append({**case, "actual":(type(exc).__name__ + ": " + str(exc))[:500], "value":None, "passed":False})
    return json.dumps({"kind":"results", "results":results})

run_coding_rule(__coding_request_json)
`
