export const lesson = Object.freeze({
 id: 'alg2-2a-parent-graphs-and-attributes',
 title: 'Parent functions and their attributes',
 objectives: ['Identify parent functions from equations and graphs','Determine domain and range','Evaluate parent functions'],
 examples: [
 {question:'What is the range of f(x)=x²?',steps:['A real square is nonnegative.','Every nonnegative number has a real square root.'],answer:'[0,∞)'},
 {question:'What is the domain of f(x)=√x?',steps:['A real square root requires a nonnegative radicand.','Therefore x ≥ 0.'],answer:'[0,∞)'}
 ]
});
export const families = Object.freeze({
 linear:{evaluate:x=>x,domain:'R',range:'R'},
 quadratic:{evaluate:x=>x*x,domain:'R',range:'[0,∞)'},
 cubic:{evaluate:x=>x*x*x,domain:'R',range:'R'},
 absolute:{evaluate:x=>Math.abs(x),domain:'R',range:'[0,∞)'},
 squareRoot:{evaluate:x=>x>=0?Math.sqrt(x):null,domain:'[0,∞)',range:'[0,∞)'},
 cubeRoot:{evaluate:x=>Math.cbrt(x),domain:'R',range:'R'},
 reciprocal:{evaluate:x=>x===0?null:1/x,domain:'R\\{0}',range:'R\\{0}'},
 exponential:{evaluate:x=>2**x,domain:'R',range:'(0,∞)'},
 exponential10:{evaluate:x=>10**x,domain:'R',range:'(0,∞)'},
 exponentialE:{evaluate:x=>Math.exp(x),domain:'R',range:'(0,∞)'},
 logarithmic:{evaluate:x=>x>0?Math.log2(x):null,domain:'(0,∞)',range:'R'},
 logarithmic10:{evaluate:x=>x>0?Math.log10(x):null,domain:'(0,∞)',range:'R'},
 logarithmicE:{evaluate:x=>x>0?Math.log(x):null,domain:'(0,∞)',range:'R'}
});
export function practice(seed=0) {
 if(!Number.isSafeInteger(seed)||seed<0) throw new RangeError('Invalid seed');
 const keys=Object.keys(families);
 const family=keys[seed%keys.length];
 const n=Math.floor(seed/keys.length)%7-3;
 const labels={linear:'x',quadratic:'x²',cubic:'x³',absolute:'|x|',squareRoot:'√x',cubeRoot:'∛x',reciprocal:'1/x',exponential:'2^x',exponential10:'10^x',exponentialE:'e^x',logarithmic:'log₂(x)',logarithmic10:'log₁₀(x)',logarithmicE:'ln(x)'};
 const x=family==='squareRoot'?n*n:family==='cubeRoot'?n**3:family==='reciprocal'?(n||1):family==='logarithmic'?2**n:family==='logarithmic10'?10**n:family==='logarithmicE'?Math.exp(n):n;
 return {family,x,prompt:'Evaluate f(x) = '+labels[family]+' at x = '+(family==='logarithmicE'?'e^('+n+')':x)+(family==='exponentialE'?' (round to 10 decimal places)':''),answer:families[family].evaluate(x)};
}
export function grade(question,response) {
 if(typeof response!=='number' && (typeof response!=='string'||!response.trim())) return false;
 const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
 let n=response;
 if(typeof response==='string'){
  const parts=response.trim().split('/').map(s=>s.trim());
  if(parts.length>2||!parts.every(s=>decimal.test(s))) return false;
  const numerator=Number(parts[0]);
  const denominator=parts.length===2?Number(parts[1]):1;
  if(!Number.isFinite(numerator)||!Number.isFinite(denominator)||denominator===0) return false;
  n=numerator/denominator;
 }
 if(!Number.isFinite(n)||!Number.isFinite(question.answer)) return false;
 if(question.family==='logarithmicE' && Math.abs(question.answer)<1e-12) return n===0;
 if(n===0||question.answer===0) return n===question.answer;
 if(question.family==='exponentialE') return Math.abs(n-question.answer)<=5e-11+Number.EPSILON*Math.abs(question.answer);
 return Math.abs(n-question.answer)<=1e-9*Math.max(Math.abs(question.answer),Math.abs(n));
}
export function graphSamples(family,min=-5,max=5,steps=100) {
 if(!Object.hasOwn(families,family)||!Number.isFinite(min)||!Number.isFinite(max)||min>=max||!Number.isInteger(steps)||steps<1||steps>2000) throw new RangeError('Invalid graph parameters');
 const points=[];
 for(let i=0;i<=steps;i++){const x=min+(max-min)*i/steps;const y=families[family].evaluate(x);if(family==='reciprocal'&&i>0&&points.at(-1)?.x<0&&x>0)points.push({x:0,y:null});points.push({x,y:Number.isFinite(y)?y:null});}
 return points;
}

export const reciprocalInterval = Object.freeze({ family: 'reciprocal', start: 1, end: 4 });
export function reciprocalIntervalEndpoints() {
 return [reciprocalInterval.start,reciprocalInterval.end].map(x=>({
  x,y:families[reciprocalInterval.family].evaluate(x)
 }));
}
export function gradeReciprocalIntervalMinimum(response) {
 return grade({family:reciprocalInterval.family,answer:reciprocalIntervalEndpoints()[1].y},response);
}
