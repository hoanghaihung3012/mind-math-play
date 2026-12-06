// Formula parser: text -> AST -> fast closure (no eval), plus MathML for the typeset view.
// Supports + - * / ^ !, implicit multiplication (2x, 3sin(x), x(x+1)), |abs|,
// functions with or without parentheses (sin x, sin^2(x)), constants and sum(n, a, b, expr).

export class ParseError extends Error {}

const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  sec: (v) => 1 / Math.cos(v), csc: (v) => 1 / Math.sin(v), cot: (v) => 1 / Math.tan(v),
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  sqrt: Math.sqrt, cbrt: Math.cbrt, exp: Math.exp,
  ln: Math.log, log: Math.log10, log2: Math.log2,
  abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  sign: Math.sign, sgn: Math.sign, frac: (v) => v - Math.floor(v),
  min: Math.min, max: Math.max,
  mod: (a, b) => ((a % b) + b) % b,
  atan2: Math.atan2, pow: Math.pow,
};
const ARITY = { min: [1, 99], max: [1, 99], mod: [2, 2], atan2: [2, 2], pow: [2, 2] };
const CONSTS = { pi: Math.PI, 'π': Math.PI, tau: 2 * Math.PI, 'τ': 2 * Math.PI, e: Math.E, phi: (1 + Math.sqrt(5)) / 2, 'φ': (1 + Math.sqrt(5)) / 2 };
const THETA_NAMES = ['θ', 'theta', 't'];
const NAMES = [...Object.keys(FUNCS), ...Object.keys(CONSTS), 'theta', 'sum'].sort((a, b) => b.length - a.length);

// ── tokenizer ──
function tokenize(src) {
  const out = [];
  let i = 0;
  const s = src.replace(/[×·∙]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/√/g, 'sqrt');
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
    if (num && /\d|\./.test(c)) {
      // "2e" followed by a non-digit is 2·e, not an exponent
      const text = /e[+-]?\d/i.test(num[0]) ? num[0] : num[1];
      out.push({ t: 'num', v: parseFloat(text), at: i });
      i += text.length;
      continue;
    }
    if (/[a-zA-Zθπτφ]/.test(c)) {
      const rest = s.slice(i).toLowerCase();
      const name = NAMES.find((n) => rest.startsWith(n)) || c.toLowerCase();
      out.push({ t: 'id', v: name, at: i });
      i += name.length;
      continue;
    }
    if ('+-*/^(),|!'.includes(c)) { out.push({ t: c, at: i }); i++; continue; }
    if (c === '[' || c === '{') { out.push({ t: '(', at: i }); i++; continue; }
    if (c === ']' || c === '}') { out.push({ t: ')', at: i }); i++; continue; }
    throw new ParseError(`Unexpected “${c}”`);
  }
  out.push({ t: 'end', at: s.length });
  return out;
}

// ── parser ──
export function parseTree(src, mode = 'x') {
  if (!src.trim()) throw new ParseError('Type a formula');
  const toks = tokenize(src);
  let p = 0, absDepth = 0;
  const bound = [];
  const peek = () => toks[p];
  const next = () => toks[p++];
  const expect = (t, msg) => { if (peek().t !== t) throw new ParseError(msg); return next(); };

  const startsFactor = (tk) =>
    tk.t === 'num' || tk.t === 'id' || tk.t === '(' || (tk.t === '|' && absDepth === 0);

  function expr() {
    let a = term();
    while (peek().t === '+' || peek().t === '-') {
      const op = next().t;
      a = { type: 'bin', op, a, b: term() };
    }
    return a;
  }
  function term() {
    let a = unary();
    for (;;) {
      const tk = peek();
      if (tk.t === '*' || tk.t === '/') { next(); a = { type: 'bin', op: tk.t, a, b: unary() }; }
      else if (startsFactor(tk)) a = { type: 'bin', op: '*', a, b: power(), implicit: true };
      else return a;
    }
  }
  function unary() {
    if (peek().t === '-') { next(); return { type: 'neg', a: unary() }; }
    if (peek().t === '+') { next(); return unary(); }
    return power();
  }
  function power() {
    const base = postfix();
    if (peek().t === '^') { next(); return { type: 'bin', op: '^', a: base, b: unary() }; }
    return base;
  }
  function postfix() {
    let a = primary();
    while (peek().t === '!') { next(); a = { type: 'fact', a }; }
    return a;
  }
  // the argument of "sin x" / "sin 2x": a chain of implicitly multiplied factors
  function bareArg() {
    let a = peek().t === '-' ? (next(), { type: 'neg', a: power() }) : power();
    while (peek().t === 'num' || (peek().t === 'id' && !(peek().v in FUNCS)) || peek().t === '(')
      a = { type: 'bin', op: '*', a, b: power(), implicit: true };
    return a;
  }
  function args() {
    expect('(', 'Missing “(”');
    const list = [expr()];
    while (peek().t === ',') { next(); list.push(expr()); }
    expect(')', 'Missing “)”');
    return list;
  }
  function primary() {
    const tk = next();
    switch (tk.t) {
      case 'num': return { type: 'num', v: tk.v };
      case '(': { const a = expr(); expect(')', 'Missing “)”'); return { type: 'paren', a }; }
      case '|': {
        absDepth++;
        const a = expr();
        absDepth--;
        expect('|', 'Missing closing “|”');
        return { type: 'abs', a };
      }
      case 'id': return ident(tk);
      case 'end': throw new ParseError('The formula ends too early');
      default: throw new ParseError(`Unexpected “${tk.t}”`);
    }
  }
  function ident(tk) {
    const name = tk.v;
    if (name === 'sum') {
      expect('(', 'Write sum(n, from, to, expression)');
      const idx = expect('id', 'sum needs an index letter first, like sum(n, 0, 3, ...)').v;
      expect(',', 'Write sum(n, from, to, expression)');
      const lo = expr(); expect(',', 'Write sum(n, from, to, expression)');
      const hi = expr(); expect(',', 'Write sum(n, from, to, expression)');
      bound.push(idx);
      const body = expr();
      bound.pop();
      expect(')', 'Missing “)”');
      return { type: 'sum', idx, lo, hi, body };
    }
    if (name in FUNCS) {
      let exponent = null;
      if (peek().t === '^') { next(); exponent = unary(); }
      const list = peek().t === '(' ? args() : [bareArg()];
      const [min, max] = ARITY[name] || [1, 1];
      if (list.length < min || list.length > max)
        throw new ParseError(`${name} takes ${min === max ? min : `${min}+`} input${max > 1 ? 's' : ''}`);
      const call = { type: 'call', fn: name, args: list };
      return exponent ? { type: 'bin', op: '^', a: call, b: exponent } : call;
    }
    if (bound.includes(name)) return { type: 'var', name };
    if ((mode === 'x' || mode === 'custom-x') && name === 'x') return { type: 'var', name: 'x' };
    if ((mode === 'r' || mode === 'custom-r') && THETA_NAMES.includes(name)) return { type: 'var', name: 'x', show: 'θ' };
    if (mode.startsWith('custom-') && name === 'a') return { type: 'var', name: 'a' };
    if (name in CONSTS) return { type: 'const', name };
    if (mode === 'r' && name === 'x') throw new ParseError('Use θ for polar graphs');
    if (mode === 'x' && THETA_NAMES.includes(name)) throw new ParseError('Use x here, or switch to Polar');
    throw new ParseError(`Unknown name “${name}”`);
  }

  const tree = expr();
  if (peek().t !== 'end') throw new ParseError(peek().t === ')' ? 'Extra “)”' : `Unexpected “${peek().t === 'id' ? peek().v : peek().t}”`);
  return tree;
}

// ── compiler: AST -> (x) => number, built from closures ──
function gamma(z) {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61571750206537, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  z -= 1;
  let a = c[0];
  const t = z + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += c[i] / (z + i);
  return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * a;
}
function factorial(n) {
  if (Number.isInteger(n) && n >= 0) {
    if (n > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }
  return gamma(n + 1);
}

function build(node) {
  switch (node.type) {
    case 'num': { const v = node.v; return () => v; }
    case 'const': { const v = CONSTS[node.name]; return () => v; }
    case 'var': { const k = node.name; return (env) => env[k]; }
    case 'paren': return build(node.a);
    case 'neg': { const a = build(node.a); return (env) => -a(env); }
    case 'abs': { const a = build(node.a); return (env) => Math.abs(a(env)); }
    case 'fact': { const a = build(node.a); return (env) => factorial(a(env)); }
    case 'call': {
      const f = FUNCS[node.fn], list = node.args.map(build);
      if (list.length === 1) { const a = list[0]; return (env) => f(a(env)); }
      return (env) => f(...list.map((g) => g(env)));
    }
    case 'sum': {
      const lo = build(node.lo), hi = build(node.hi), body = build(node.body), k = node.idx;
      return (env) => {
        const a = Math.ceil(lo(env)), b = Math.floor(hi(env));
        if (!(b - a < 1e5)) return NaN;
        const saved = env[k];
        let s = 0;
        for (let i = a; i <= b; i++) { env[k] = i; s += body(env); }
        env[k] = saved;
        return s;
      };
    }
    case 'bin': {
      const a = build(node.a), b = build(node.b);
      switch (node.op) {
        case '+': return (env) => a(env) + b(env);
        case '-': return (env) => a(env) - b(env);
        case '*': return (env) => a(env) * b(env);
        case '/': return (env) => a(env) / b(env);
        case '^': return (env) => {
          const base = a(env), ex = b(env);
          // real odd roots of negatives, e.g. x^(1/3)
          if (base < 0 && !Number.isInteger(ex)) {
            const inv = 1 / ex;
            if (Math.abs(inv - Math.round(inv)) < 1e-9 && Math.round(inv) % 2 !== 0) return -((-base) ** ex);
          }
          return base ** ex;
        };
      }
    }
  }
  throw new ParseError('Could not read the formula');
}

export function compile(tree) {
  const fn = build(tree);
  const env = { x: 0 };
  return (x) => { env.x = x; return fn(env); };
}

export function compileEnvironment(tree) {
  return build(tree);
}

// numbers in the range boxes may use pi, e, fractions: "-2pi", "pi/2"
export function parseNumber(text) {
  const v = compile(parseTree(String(text), 'x'))(NaN);
  if (!Number.isFinite(v)) throw new ParseError('Not a number');
  return v;
}

// ── MathML ──
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const mi = (s) => `<mi>${esc(s)}</mi>`;
const mo = (s) => `<mo>${esc(s)}</mo>`;
const PREC = { '+': 1, '-': 1, '*': 2, '/': 3, '^': 4 };
const prec = (n) => n.type === 'bin' ? PREC[n.op] : n.type === 'neg' ? 1.5 : 5;
const wrap = (inner) => `<mrow>${mo('(')}${inner}${mo(')')}</mrow>`;
const fmtNum = (v) => `<mn>${Number.isInteger(v) ? v : +v.toPrecision(10)}</mn>`;
const FN_LABEL = { arcsin: 'sin⁻¹', arccos: 'cos⁻¹', arctan: 'tan⁻¹', asin: 'sin⁻¹', acos: 'cos⁻¹', atan: 'tan⁻¹' };

function ml(n) {
  switch (n.type) {
    case 'num': return fmtNum(n.v);
    case 'const': return mi({ pi: 'π', tau: 'τ', phi: 'φ' }[n.name] || n.name);
    case 'var': return mi(n.show || n.name);
    case 'paren': return wrap(ml(n.a));
    case 'abs': return `<mrow>${mo('|')}${ml(n.a)}${mo('|')}</mrow>`;
    case 'neg': return `<mrow>${mo('−')}${prec(n.a) < 2 ? wrap(ml(n.a)) : ml(n.a)}</mrow>`;
    case 'fact': return `<mrow>${prec(n.a) < 5 ? wrap(ml(n.a)) : ml(n.a)}${mo('!')}</mrow>`;
    case 'sum':
      return `<mrow><munderover>${mo('∑')}<mrow>${mi(n.idx)}${mo('=')}${ml(n.lo)}</mrow>${ml(n.hi)}</munderover>${ml(n.body)}</mrow>`;
    case 'call': {
      if (n.fn === 'sqrt') return `<msqrt>${ml(n.args[0])}</msqrt>`;
      if (n.fn === 'cbrt') return `<mroot>${ml(n.args[0])}<mn>3</mn></mroot>`;
      if (n.fn === 'abs') return `<mrow>${mo('|')}${ml(n.args[0])}${mo('|')}</mrow>`;
      if (n.fn === 'exp') return `<msup>${mi('e')}${ml(n.args[0])}</msup>`;
      if (n.fn === 'floor') return `<mrow>${mo('⌊')}${ml(n.args[0])}${mo('⌋')}</mrow>`;
      if (n.fn === 'ceil') return `<mrow>${mo('⌈')}${ml(n.args[0])}${mo('⌉')}</mrow>`;
      const inner = n.args.map(ml).join(mo(','));
      return `<mrow><mi mathvariant="normal">${esc(FN_LABEL[n.fn] || n.fn)}</mi><mo>&#x2061;</mo>${wrap(inner)}</mrow>`;
    }
    case 'bin': {
      const p = PREC[n.op];
      if (n.op === '/') return `<mfrac>${ml(strip(n.a))}${ml(strip(n.b))}</mfrac>`;
      if (n.op === '^') {
        const base = n.a.type === 'call' && !['sqrt', 'abs', 'floor', 'ceil', 'cbrt'].includes(n.a.fn)
          ? null : (prec(n.a) <= p || n.a.type === 'neg' ? wrap(ml(n.a)) : ml(n.a));
        if (base === null) {   // sin²(x)
          const c = n.a;
          return `<mrow><msup><mi mathvariant="normal">${esc(FN_LABEL[c.fn] || c.fn)}</mi>${ml(strip(n.b))}</msup><mo>&#x2061;</mo>${wrap(c.args.map(ml).join(mo(',')))}</mrow>`;
        }
        return `<msup>${base}${ml(strip(n.b))}</msup>`;
      }
      const L = prec(n.a) < p && !(n.a.type === 'neg' && n.op === '*') ? wrap(ml(n.a)) : ml(n.a);
      const rightNeedsParen = prec(n.b) < p || (prec(n.b) === p && n.op === '-') || (n.op === '*' && n.b.type === 'neg');
      const R = rightNeedsParen ? wrap(ml(n.b)) : ml(n.b);
      const op = n.op === '*' ? (n.implicit && !(n.b.type === 'num') ? '&#x2062;' : '·') : n.op === '-' ? '−' : n.op;
      return `<mrow>${L}<mo>${op}</mo>${R}</mrow>`;
    }
  }
  return '';
}
const strip = (n) => (n.type === 'paren' ? n.a : n);

export function toMathML(tree) {
  return `<math display="inline">${ml(tree)}</math>`;
}

export function lhsMathML(mode) {
  return mode === 'r'
    ? '<math><mi>r</mi><mo>(</mo><mi>θ</mi><mo>)</mo><mo>=</mo></math>'
    : '<math><mi>f</mi><mo>(</mo><mi>x</mi><mo>)</mo><mo>=</mo></math>';
}
