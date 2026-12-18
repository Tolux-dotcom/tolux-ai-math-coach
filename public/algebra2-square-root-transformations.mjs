import { grade } from "./algebra2-parent-functions.mjs";

// TEKS §111.40(c)(4)(C): g(x) = a√(b(x-c)) + d.
const cases = [
  [2,1,0,0,"2√x","vertical-stretch"],
  [-2,1,0,0,"−2√x","vertical-reflection-stretch"],
  [1,1,0,3,"√x + 3","up"],
  [1,1,0,-3,"√x − 3","down"],
  [1,4,0,0,"√(4x)","horizontal-compression"],
  [1,-4,0,0,"√(−4x)","horizontal-reflection-compression"],
  [1,1,2,0,"√(x − 2)","right"],
  [1,1,-2,0,"√(x + 2)","left"],
  [0.5,1,0,0,"½√x","vertical-compression"],
  [1,0.25,0,0,"√(x/4)","horizontal-stretch"]
];

export const transformationCount = cases.length;
export const effects = Object.freeze({
  "vertical-stretch": "Vertical stretch by 2",
  "vertical-reflection-stretch": "Reflection across the x-axis and vertical stretch by 2",
  "up": "Shift up 3 units",
  "down": "Shift down 3 units",
  "horizontal-compression": "Horizontal compression by a factor of 1/4",
  "horizontal-reflection-compression": "Reflection across the y-axis and horizontal compression by a factor of 1/4",
  "right": "Shift right 2 units",
  "left": "Shift left 2 units",
  "vertical-compression": "Vertical compression by a factor of 1/2",
  "horizontal-stretch": "Horizontal stretch by 4"
});

export function evaluateTransformation({a,b,c,d}, x) {
  if (![a,b,c,d,x].every(Number.isFinite) || b === 0) return null;
  const radicand = b * (x-c);
  return radicand < 0 ? null : a * Math.sqrt(radicand) + d;
}

export function transformationPractice(seed=0) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError("Invalid transformation seed");
  const index = seed % transformationCount;
  const [a,b,c,d,equation,effect] = cases[index];
  const x = c + 4/b;
  const answer = evaluateTransformation({a,b,c,d}, x);
  const choices = [effect, ...[1,3,6].map(offset => cases[(index+offset)%transformationCount][5])];
  // Rotate the answer position rather than placing the correct option first.
  const offset = index % choices.length;
  return {
    a,b,c,d,equation,x,answer,effect,
    choices: choices.slice(offset).concat(choices.slice(0,offset)),
    prompt: "For g(x) = " + equation + ", find g(" + x + ").",
    description: "Endpoint (" + c + ", " + d + "); extends " + (b>0?"right":"left") + " and " + (a>0?"up":"down") + "."
  };
}

export function transformationGraph(question) {
  const {a,b,c,d,x,answer} = question;
  const xLimit = Math.max(10, Math.ceil(Math.max(Math.abs(x),Math.abs(c)) + 2));
  const yLimit = Math.max(7, Math.ceil(Math.max(Math.abs(answer),Math.abs(d)) + 1));
  const samples = Array.from({length:65},(_,i)=>{
    const t=i/8;
    return [c+t*t/b,a*t+d];
  }).filter(([px,py])=>Math.abs(px)<=xLimit && Math.abs(py)<=yLimit);
  return {xLimit,yLimit,samples};
}

export function gradeTransformationValue(question,response) {
  return grade(question,response);
}

export function gradeTransformationEffect(question,response) {
  return typeof response === "string" && question.effect === response;
}
