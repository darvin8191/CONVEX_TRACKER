// names.js <file.js | index.html> ... : is any name declared twice in one scope? JavaScript says nothing about two functions with one name: the later one
// silently wins. That is how the net of a client's bill was lost in 1.6.2 (billSum). Needs acorn (npm i -g acorn). build.py runs it on every build.
const fs = require('fs'), acorn = require('acorn');
let bad = 0;
for (const f of process.argv.slice(2)) {
  const t = fs.readFileSync(f, 'utf8');
  const parts = /\.html$/.test(f) ? [...t.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => ({ code: m[1], at: t.slice(0, m.index).split('\n').length })) : [{ code: t, at: 1 }];
  const globals = new Map();
  parts.forEach((p, pi) => {
    let ast;
    try { ast = acorn.parse(p.code, { ecmaVersion: 'latest', locations: true, allowReturnOutsideFunction: true }); } catch (e) { if (!/^\s*[\[{]/.test(p.code)) console.log(f, 'part', pi, 'does not parse:', e.message); return; }
    const line = (n) => n.loc.start.line + p.at - 1;
    const note = (scope, name, node, kind) => { const old = scope.get(name); if (old && !(old.kind === 'var' && kind === 'var')) { bad++; console.log(`${f}: "${name}" declared twice in one scope: line ${old.line} (${old.kind}) and line ${line(node)} (${kind})`); } if (!old || kind === 'function') scope.set(name, { line: line(node), kind }); };
    const names = (pat, cb) => { if (!pat) return; if (pat.type === 'Identifier') cb(pat); else if (pat.type === 'ObjectPattern') pat.properties.forEach((q) => names(q.value || q.argument, cb)); else if (pat.type === 'ArrayPattern') pat.elements.forEach((q) => names(q, cb)); else if (pat.type === 'AssignmentPattern') names(pat.left, cb); else if (pat.type === 'RestElement') names(pat.argument, cb); };
    // walk with one scope for each function and one for each block (function declarations inside blocks are block scoped in strict code)
    const go = (node, fnScope, blockScope) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach((n) => go(n, fnScope, blockScope));
      if (!node.type) return;
      if (node.type === 'FunctionDeclaration' && node.id) note(blockScope, node.id.name, node.id, 'function');
      if (/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(node.type)) { const s = new Map(); node.params.forEach((q) => names(q, (i) => s.set(i.name, { line: line(i), kind: 'parameter' }))); if (node.body.type === 'BlockStatement') node.body.body.forEach((n) => go(n, s, s)); else go(node.body, s, s); node.params.forEach((q) => go(q, s, s)); return; }
      if (node.type === 'VariableDeclaration') node.declarations.forEach((d) => names(d.id, (i) => note(node.kind === 'var' ? fnScope : blockScope, i.name, i, node.kind)));
      const inner = node.type === 'BlockStatement' || /^(For|ForIn|ForOf|Switch)Statement$/.test(node.type) || node.type === 'CatchClause' ? new Map() : blockScope;
      for (const k of Object.keys(node)) { if (k === 'loc' || k === 'type') continue; const v = node[k]; if (v && typeof v === 'object') go(v, fnScope, inner); }
    };
    ast.body.forEach((n) => go(n, globals, globals));
  });
  console.log(f, parts.length, 'script(s) read');
}
console.log(bad ? bad + ' name(s) declared twice' : 'no name declared twice in one scope');
process.exit(bad ? 1 : 0);
