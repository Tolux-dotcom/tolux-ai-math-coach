const SUPERSCRIPT = Object.fromEntries([..."⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ˣⁿᵗ"].map((x, i) => [x, "0123456789-+xnt"[i]]));
const NUMBER = "[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const NUMBER_RE = new RegExp(`^(${NUMBER})(?:/(${NUMBER}))?$`);

function normalize(value) {
  return String(value ?? "").trim()
    // Convert before NFKC: NFKC alone turns x² into x2.
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ˣⁿᵗ]+/g, run => "^" + [...run].map(x => SUPERSCRIPT[x]).join(""))
    .normalize("NFKC").toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/\\leq?\b|<=/g, "≤").replace(/\\geq?\b|>=/g, "≥").replace(/\\neq?\b|!=/g, "≠")
    .replace(/\\?\b(?:infinity|inf)\b/g, "∞")
    .replace(/\bunions?\b|\s+u\s+/g, "∪")
    .replace(/[×·⋅]/g, "*")
    .replace(/\b(sqrt|cbrt)(?=\s*\()/g, s => s === "sqrt" ? "√" : "∛")
    .replace(/([√∛])\(\s*([a-z0-9.]+)\s*\)/g, "$1$2")
    .replace(/^answer\s*(?:is|=|:)\s*/, "")
    .replace(/^x\s+(?:is\s+)|^x\s*:\s*/g, "x=")
    .replace(/\s+\band\b\s+/g, " and ").replace(/\s+\bor\b\s+/g, " or ")
    // Keep a boundary between consecutive numbers and standalone conjunctions.
    .replace(/(?<=\d)\s+(?=\d)/g, "~")
    .replace(/\s+(?=(?:and|or)\s)|(?<=\s(?:and|or))\s+/g, "\u0000")
    .replace(/\s+/g, "").replace(/\u0000/g, " ")
    .replace(/\b(log)_+(?=[0-9])/g, "$1")
    .replace(/[.;!,]+$/, "");
}

function number(value) {
  const match = value.replace(/^[xy]=/, "").match(NUMBER_RE);
  if (!match) return null;
  const divisor = match[2] === undefined ? 1 : Number(match[2]);
  if (!divisor) return null;
  const output = Number(match[1]) / divisor;
  return Number.isFinite(output) ? output : null;
}

function unsignedLabel(value) {
  return value.replace(/^(?:y|f\(x\))=/, "");
}

function solutionList(value) {
  // Never sort ordered pairs, triples, systems, or interval endpoints.
  if (/^\s*[({[]/.test(value) || /[<>≤≥≠;∪]/.test(value)) return null;
  const parts = value.split(/,| and | or /);
  if (parts.length < 2) return null;
  const numbers = parts.map(part => part.startsWith("y=") ? null : number(part));
  return numbers.every(x => x !== null) ? numbers.sort((a,b) => a-b) : null;
}

const special = new Map([
  ...["no solution", "no solutions", "no real solution", "no real solutions", "none", "empty set", "∅"].map(x => [normalize(x), "none"]),
  ...["all real numbers", "all real x", "all reals", "infinitely many solutions", "infinite solutions", "all values of x"].map(x => [normalize(x), "all"]),
]);

function sameValue(a, b) {
  if (a === b) return true;
  if (special.has(a) && special.get(a) === special.get(b)) return true;
  const aLabel = a.match(/^[xy](?==)/)?.[0], bLabel = b.match(/^[xy](?==)/)?.[0];
  if (aLabel && bLabel && aLabel !== bLabel) return false;
  const x = number(a), y = number(b);
  if (x !== null && y !== null) return Math.abs(x-y) < 1e-8;
  const u = solutionList(a), v = solutionList(b);
  if (u && v && u.length === v.length) return u.every((n,i) => Math.abs(n-v[i]) < 1e-8);
  const left = unsignedLabel(a), right = unsignedLabel(b);
  return left === right;
}

export function gradeAlgebra2Answer(input, item) {
  const response = normalize(input);
  if (!response || !item?.answer_key) return false;
  return [item.answer_key, ...(item.accepted_answers ?? [])].some(key => sameValue(response, normalize(key)));
}
