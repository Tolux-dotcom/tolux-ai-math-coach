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
 const family=Object.keys(families)[seed%Object.keys(families).length];
 const n=1+Math.floor(seed/9)%5;
 const x=family==='squareRoot'?n*n:family==='cubeRoot'?n**3:family.startsWith('logarithmic')?({logarithmic:2,logarithmic10:10,logarithmicE:Math.E}[family])**n:n;
 return {family,x,prompt:'Evaluate the '+family+' parent function at x='+x,answer:families[family].evaluate(x)};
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
 return Number.isFinite(n)&&Number.isFinite(question.answer)&&Math.abs(n-question.answer)<=1e-9*Math.max(1,Math.abs(question.answer));
}
export function graphSamples(family,min=-5,max=5,steps=100) {
 if(!Object.hasOwn(families,family)||!Number.isFinite(min)||!Number.isFinite(max)||min>=max||!Number.isInteger(steps)||steps<1||steps>2000) throw new RangeError('Invalid graph parameters');
 const points=[];
 for(let i=0;i<=steps;i++){const x=min+(max-min)*i/steps;const y=families[family].evaluate(x);if(family==='reciprocal'&&i>0&&points.at(-1)?.x<0&&x>0)points.push({x:0,y:null});points.push({x,y:Number.isFinite(y)?y:null});}
 return points;
}
