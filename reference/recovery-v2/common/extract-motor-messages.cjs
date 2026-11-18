#!/usr/bin/env node
// Read-only AST extraction of public locale data. Never import or evaluate QIC code.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../../..');
const input = path.join(root, 'reference/motor-public/assets/index-X2LgJmRT.js');
const source = fs.readFileSync(input, 'utf8');
const tree = ts.createSourceFile(input, source, ts.ScriptTarget.ESNext, false, ts.ScriptKind.JS);
const definitions = new Map();
for (const statement of tree.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const declaration of statement.declarationList.declarations) {
    if (ts.isIdentifier(declaration.name) && declaration.initializer) {
      definitions.set(declaration.name.text, declaration.initializer);
    }
  }
}
const memo = new Map();
const active = new Set();
function literal(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isParenthesizedExpression(node)) return literal(node.expression);
  if (ts.isIdentifier(node)) {
    if (memo.has(node.text)) return memo.get(node.text);
    if (active.has(node.text)) throw new Error('Cyclic literal data: ' + node.text);
    const definition = definitions.get(node.text);
    if (!definition) throw new Error('Unknown literal data identifier: ' + node.text);
    active.add(node.text);
    const result = literal(definition);
    active.delete(node.text);
    memo.set(node.text, result);
    return result;
  }
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) {
    const result = Object.create(null);
    for (const property of node.properties) {
      if (ts.isSpreadAssignment(property)) {
        Object.assign(result, literal(property.expression));
      } else if (ts.isShorthandPropertyAssignment(property)) {
        result[property.name.text] = literal(property.name);
      } else if (ts.isPropertyAssignment(property)) {
        const name = property.name;
        if (!ts.isIdentifier(name) && !ts.isStringLiteral(name) && !ts.isNumericLiteral(name)) {
          throw new Error('Computed locale property not accepted');
        }
        result[name.text] = literal(property.initializer);
      } else {
        throw new Error('Executable locale property not accepted');
      }
    }
    return result;
  }
  if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
      ts.isIdentifier(node.expression.expression) && node.expression.expression.text === 'JSON' &&
      node.expression.name.text === 'parse' && node.arguments.length === 1) {
    const text = literal(node.arguments[0]);
    if (typeof text !== 'string') throw new Error('JSON locale argument must be literal text');
    return JSON.parse(text);
  }
  if (ts.isPrefixUnaryExpression(node)) {
    const value = literal(node.operand);
    if (typeof value !== 'number') throw new Error('Only literal numbers may have a sign');
    if (node.operator === ts.SyntaxKind.MinusToken) return -value;
    if (node.operator === ts.SyntaxKind.PlusToken) return value;
  }
  throw new Error('Non-literal locale data is not executed: ' + ts.SyntaxKind[node.kind]);
}
function flatten(value, prefix = '', result = Object.create(null)) {
  if (typeof value === 'string') result[prefix] = value;
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? prefix + '.' + key : key, result);
  }
  return result;
}
const counts = {};
for (const locale of ['ar', 'en']) {
  const messages = literal(definitions.get(locale));
  const text = flatten(messages);
  counts[locale] = Object.keys(text).length;
  const output = {
    sourceUrl: 'https://static.qic.online/apps/motor-qatar-car/b8c06208/assets/index-X2LgJmRT.js',
    sourceSha256: crypto.createHash('sha256').update(source).digest('hex'),
    method: 'Safe AST decoding of public literal locale objects and literal JSON.parse arguments; no bundle execution, network, storage, session or user data.',
    locale,
    text,
  };
  fs.writeFileSync(path.join(__dirname, 'motor-messages-' + locale + '.json'), JSON.stringify(output, null, 2) + '\n');
}
console.log(JSON.stringify({ counts, examples: ['car.selectplan.title', 'car.plate-qid.header', 'car.startdate.title', 'car.personal.title'].map(key => ({ key, ar: flatten(literal(definitions.get('ar')))[key], en: flatten(literal(definitions.get('en')))[key] })) }));
