// Node-only Vite build plugin; import from vite.config.js, not React components.
import fs from "node:fs/promises";
import path from "node:path";
import { Buffer } from "node:buffer";
import { TextDecoder } from "node:util";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parse as parseHtml } from "parse5";
import { parse as parseJs } from "@babel/parser";

export const MAX_BYTES = 5_000_000;
export const TARGET_BYTES = 4_900_000;
const formatMB = bytes => `${(bytes / 1_000_000).toFixed(3)} MB`;
const htmlDocument = /<!doctype\s+html|<html\b|<head\b|<body\b/i;
const mediaExtension = /\.(?:avif|png|jpe?g|gif|webp|svg|ico|mp3|wav|ogg|m4a|aac|mp4|webm|mov|woff2?|ttf|otf)(?:[?#].*)?$/i;
const mimeTypes = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4',
  '.aac': 'audio/aac', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mov': 'video/quicktime', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.otf': 'font/otf',
};
const namespaces = new Set([
  'http://www.w3.org/1999/xhtml', 'http://www.w3.org/2000/svg',
  'http://www.w3.org/1998/Math/MathML', 'http://www.w3.org/1999/xlink',
  'http://www.w3.org/XML/1998/namespace', 'http://www.w3.org/2000/xmlns/',
]);
const fail = (message) => { throw new Error(`[creative packaging] ${message}`); };
const calendarModule = path.join(path.dirname(fileURLToPath(import.meta.url)), 'calendarClock.js').replaceAll('\\', '/');

function languageList(value, label) {
  if (!Array.isArray(value) || !value.length || value.some(code =>
    typeof code !== 'string' || !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(code))) {
    fail(`${label}: languages must be a nonempty array of lowercase language codes`);
  }
  if (!value.includes('en')) fail(`${label}: languages must include en`);
  if (new Set(value).size !== value.length) fail(`${label}: duplicate language codes`);
  return ['en', ...value.filter(code => code !== 'en').sort()];
}

function languageNodes(html, label) {
  const tree = parseHtml(html, { sourceCodeLocationInfo: true });
  const head = tree.childNodes.find(node => node.tagName === 'html')?.childNodes.find(node => node.tagName === 'head');
  if (!head?.sourceCodeLocation?.startTag) fail(`${label}: language metadata requires an explicit head element`);
  const metas = [];
  walk(tree, node => {
    if (node.tagName === 'meta' && node.attrs.some(attr => attr.name === 'name' && attr.value.toLowerCase() === 'acs-languages')) metas.push(node);
  });
  if (metas.length > 1) fail(`${label}: duplicate acs-languages metadata`);
  if (metas[0] && metas[0].parentNode !== head) fail(`${label}: acs-languages must be directly inside head`);
  return { head, meta: metas[0] };
}

export function validateLanguageMetadata(html, expected, label = 'creative') {
  const { meta } = languageNodes(html, label);
  if (!meta) fail(`${label}: missing acs-languages metadata`);
  const content = meta.attrs.find(attr => attr.name === 'content')?.value;
  const languages = languageList(typeof content === 'string' ? content.split(',') : [], label);
  if (expected && languages.join(',') !== languageList(expected, label).join(',')) {
    fail(`${label}: acs-languages (${content}) does not match configured languages (${languageList(expected, label).join(',')})`);
  }
  return languages;
}

// Change only the metadata source range, preserving raw MRAID script bytes.
export function prepareLanguageMetadata(html, languages = ['en'], { label = 'creative', replace = false } = {}) {
  const codes = languageList(languages, label);
  const { head, meta } = languageNodes(html, label);
  if (meta && !replace) validateLanguageMetadata(html, codes, label);
  const tag = `<meta name="acs-languages" content="${codes.join(',')}" />`;
  if (meta) {
    const { startOffset, endOffset } = meta.sourceCodeLocation;
    return html.slice(0, startOffset) + tag + html.slice(endOffset);
  }
  const offset = head.sourceCodeLocation.endTag?.startOffset;
  if (offset === undefined) fail(`${label}: language metadata requires an explicit closing head tag`);
  return html.slice(0, offset) + tag + '\n' + html.slice(offset);
}

const translationName = name => name === 'translations' || name === 'TRANSLATIONS';

function dictionaryProperties(node, label) {
  if (node?.type === 'CallExpression' && memberPath(node.callee) === 'Object.freeze' && node.arguments.length === 1) node = node.arguments[0];
  if (node?.type !== 'ObjectExpression') fail(`${label}: automatic language discovery requires a literal translations object; use an explicit language list for other formats`);
  const properties = new Map();
  for (const item of node.properties) {
    const key = item.key?.type === 'Identifier' ? item.key.name : item.key?.value;
    if (item.type !== 'ObjectProperty' || item.computed || typeof key !== 'string' || properties.has(key)) {
      fail(`${label}: translation dictionaries cannot use spreads, computed keys, methods, or duplicate keys in auto mode`);
    }
    properties.set(key, item.value);
  }
  if (!properties.size) fail(`${label}: translation dictionaries must not be empty`);
  return properties;
}

function dictionaryLanguages(node, label) {
  const translations = dictionaryProperties(node, label);
  const languages = languageList([...translations.keys()], label);
  const messageKeys = (value, prefix = []) => {
    const keys = [];
    for (const [key, child] of dictionaryProperties(value, label)) {
      const location = [...prefix, key];
      if (child.type === 'ObjectExpression') keys.push(...messageKeys(child, location));
      else if (child.type === 'StringLiteral' && child.value.trim()) keys.push(JSON.stringify(location));
      else fail(`${label}: auto-discovered messages must be nonempty literal strings or nested message objects`);
    }
    return keys.sort();
  };
  const englishKeys = JSON.stringify(messageKeys(translations.get('en')));
  for (const language of languages) {
    if (JSON.stringify(messageKeys(translations.get(language))) !== englishKeys) {
      fail(`${label}: ${language} message keys do not match en; complete the translations before declaring support`);
    }
  }
  return languages;
}

function languageSignals(tree, label, covered = []) {
  const signals = [];
  const add = (reason, unsupported = false) => signals.push({ label, reason, unsupported });
  const localizationLibrary = source => /^(?:(?:i18next(?:-[^/]+)?|react-i18next|react-intl|vue-i18n)(?:\/|$)|@(?:lingui|formatjs)\/)/.test(source || '');
  walk(tree, (node, parent) => {
    if (covered.some(range => node.start >= range.start && node.end <= range.end)) return;
    const member = memberPath(node);
    if (/^(?:(?:window|globalThis)\.)?navigator\.(?:language|languages|userLanguage|browserLanguage)$/.test(member)) {
      add('device-language selection without a recognized translation dictionary');
    }
    if (['CallExpression', 'OptionalCallExpression'].includes(node.type)) {
      if (['get', 'getAll', 'has'].includes(property(node.callee)) &&
          /^(?:language|lang|locale)$/i.test(node.arguments[0]?.value || '')) {
        add('language query/key lookup without a recognized translation dictionary');
      }
      if (/^(?:(?:window|globalThis)\.)?(?:i18n|i18next)\./i.test(memberPath(node.callee))) {
        add('custom i18n calls cannot be verified by dictionary discovery', true);
      }
      if (['Import', 'Identifier'].includes(node.callee?.type) &&
          (node.callee.type === 'Import' || node.callee.name === 'require') && localizationLibrary(node.arguments[0]?.value)) {
        add('an unsupported localization-library import', true);
      }
    }
    if (node.type === 'ImportExpression' && localizationLibrary(node.source?.value)) add('an unsupported localization-library import', true);
    if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) &&
        localizationLibrary(node.source?.value)) {
      add('an unsupported localization-library import', true);
    }
    if (node.type === 'VariableDeclarator' && node.init?.type === 'ArrayExpression' &&
        /^(?:supported_?languages|available_?languages|languages|locales)$/i.test(node.id?.name || '')) {
      add('an independently declared language list requires review', true);
    }
    if (node.type === 'ObjectProperty' && node.value?.type === 'ArrayExpression' &&
        /^(?:supported_?languages|available_?languages|languages|locales)$/i.test(node.key?.name ?? node.key?.value ?? '')) {
      add('an independently configured language list requires review', true);
    }
    if (node.type === 'VariableDeclarator' && node.id?.type === 'ObjectPattern' &&
        /^(?:(?:window|globalThis)\.)?navigator$/.test(memberPath(node.init)) &&
        node.id.properties.some(item => /^(?:language|languages|userLanguage|browserLanguage)$/.test(item.key?.name ?? item.key?.value ?? ''))) {
      add('device-language selection without a recognized translation dictionary');
    }
    if (node.type === 'ObjectExpression') {
      const entries = node.properties.filter(item => item.type === 'ObjectProperty' && !item.computed);
      const keys = entries.map(item => item.key?.name ?? item.key?.value);
      const namedMessages = parent?.type === 'VariableDeclarator' && /^(?:messages|localeMessages|locales|languageData|i18n|resources)$/i.test(parent.id?.name || '');
      if ((keys.includes('en') || namedMessages) && keys.length >= 2 && keys.every(key => typeof key === 'string' && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(key)) &&
          entries.every(item => ['ObjectExpression', 'StringLiteral'].includes(item.value.type))) {
        add('an unrecognized object with language-code keys', true);
      }
    }
  });
  return signals;
}

function discoverJsDictionaries(code, label, { defaultDictionary = false, inlineHandler = false } = {}) {
  const tree = parseJs(code, { sourceType: 'unambiguous', plugins: ['jsx'], allowReturnOutsideFunction: inlineHandler });
  const dictionaries = [];
  const imports = [];
  const covered = [];
  const register = node => {
    dictionaries.push(dictionaryLanguages(node, label));
    covered.push(node);
  };
  walk(tree, node => {
    if (node.type === 'VariableDeclarator' && translationName(node.id?.name)) {
      register(node.init);
    }
    if (node.type === 'AssignmentExpression' && ['window.translations', 'window.TRANSLATIONS'].includes(memberPath(node.left))) {
      register(node.right);
    }
    if (defaultDictionary && node.type === 'ExportDefaultDeclaration') {
      if (node.declaration.type !== 'Identifier') register(node.declaration);
      else if (!translationName(node.declaration.name)) fail(`${label}: export a literal translations dictionary or use an explicit language list`);
    }
    if (['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) && node.source) {
      const importedDictionary = node.type === 'ImportDeclaration' && node.specifiers.some(item =>
        item.type === 'ImportDefaultSpecifier' && translationName(item.local.name));
      // Preserve the default-export hint through barrel modules, including
      // export { default as translations } and chained export { default }.
      const reexportedDictionary = node.type === 'ExportNamedDeclaration' && node.specifiers.some(item => {
        const local = item.local?.name ?? item.local?.value;
        const exported = item.exported?.name ?? item.exported?.value;
        return local === 'default' && (translationName(exported) || (defaultDictionary && exported === 'default'));
      });
      imports.push({ source: node.source.value, dictionary: importedDictionary || reexportedDictionary });
    }
    if (node.type === 'ImportExpression' || (node.type === 'CallExpression' && node.callee.type === 'Import')) {
      const source = node.source ?? node.arguments[0];
      if (source?.type !== 'StringLiteral') fail(`${label}: computed dynamic imports cannot be inspected for languages; use an explicit language list`);
      imports.push({ source: source.value, dictionary: false });
    }
  });
  return { dictionaries, imports, signals: languageSignals(tree, label, covered) };
}

function matchingDictionaries(dictionaries, label, signals = []) {
  const uncertain = signals.find(signal => signal.unsupported || dictionaries.length === 0);
  if (uncertain) {
    fail(`${uncertain.label}: language review required: ${uncertain.reason}. Inspect and test each supported language, then use a recognized translations dictionary or a verified explicit language array in vite.config.js. Do not assume English-only support.`);
  }
  const languages = dictionaries[0] ?? ['en'];
  if (dictionaries.some(value => value.join(',') !== languages.join(','))) {
    fail(`${label}: translation dictionaries disagree on supported languages; do not combine partial language sets`);
  }
  return { languages, discovered: dictionaries.length > 0 };
}

function htmlDictionaries(html, label) {
  const dictionaries = [];
  const imports = [];
  const signals = [];
  const append = found => {
    dictionaries.push(...found.dictionaries);
    imports.push(...found.imports);
    signals.push(...found.signals);
  };
  walk(parseHtml(html), node => {
    if (!node.tagName) return;
    const attrs = Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]));
    if ((attrs.lang && !/^en(?:-|$)/i.test(attrs.lang)) || ['data-i18n', 'data-language', 'data-lang', 'data-locale'].some(name => Object.hasOwn(attrs, name))) {
      signals.push({ label, reason: 'language-related HTML attributes without a recognized translation dictionary', unsupported: false });
    }
    for (const [name, value] of Object.entries(attrs)) {
      if (name.startsWith('on') && value.trim()) append(discoverJsDictionaries(value, label, { inlineHandler: true }));
    }
    if (node.tagName !== 'script') return;
    if (attrs.src) {
      if (attrs.src !== 'mraid.js') imports.push({ source: attrs.src, dictionary: false });
      return;
    }
    const code = node.childNodes.map(child => child.value || '').join('');
    if (attrs.type === 'application/json' && translationName(attrs.id)) {
      JSON.parse(code);
      dictionaries.push(dictionaryLanguages(parseJs(`(${code})`).program.body[0].expression, label));
    } else if (attrs.type === 'application/json' && code.trim()) {
      JSON.parse(code);
      signals.push(...languageSignals(parseJs(`(${code})`), label));
    } else if (code.trim() && (!attrs.type || /^(?:module|(?:text|application)\/javascript)$/.test(attrs.type))) {
      append(discoverJsDictionaries(code, label));
    }
  });
  return { dictionaries, imports, signals };
}

export async function discoverGameplayLanguages(html, { root, resolve, watch = () => {} }) {
  const { dictionaries, imports, signals } = htmlDictionaries(html, 'index.html');
  const seen = new Set();
  async function inspectImported({ source, dictionary }, importer) {
    if (source.includes('?endcard')) return; // End scenes are checked independently.
    const resolved = await resolve(source, importer);
    const id = typeof resolved === 'string' ? resolved : resolved?.id;
    if (!id) {
      if (source.startsWith('.') || source.startsWith('/') || dictionary) fail(`${importer}: cannot resolve ${source} for language discovery`);
      return;
    }
    const [file, query = ''] = id.split('?');
    if (file.startsWith('\0') || /[\\/]node_modules[\\/]/.test(file) || !/\.(?:[cm]?jsx?|json)$/i.test(file)) return;
    if (query) {
      if (dictionary) fail(`${file}: queried translation imports require an explicit language list`);
      return;
    }
    const key = `${file}:${dictionary}`;
    if (seen.has(key)) return;
    seen.add(key);
    watch(file);
    const code = await fs.readFile(file, 'utf8');
    if (file.endsWith('.json')) {
      JSON.parse(code);
      if (dictionary) {
        dictionaries.push(dictionaryLanguages(parseJs(`(${code})`).program.body[0].expression, file));
      } else signals.push(...languageSignals(parseJs(`(${code})`), file));
      return;
    }
    const found = discoverJsDictionaries(code, file, { defaultDictionary: dictionary });
    dictionaries.push(...found.dictionaries);
    signals.push(...found.signals);
    for (const dependency of found.imports) await inspectImported(dependency, file);
  }
  for (const dependency of imports) await inspectImported(dependency, path.join(root, 'index.html'));
  return matchingDictionaries(dictionaries, 'gameplay', signals);
}

function endCardLanguageOptions(source, label, configured) {
  if (configured !== 'auto') return { languages: languageList(configured, label), replace: false };
  const found = htmlDictionaries(source, label);
  if (found.imports.length) fail(`${label}: inline end-card scripts before automatic language discovery`);
  const { languages, discovered } = matchingDictionaries(found.dictionaries, label, found.signals);
  // A preexisting multilingual declaration without a recognized dictionary needs review.
  if (languageNodes(source, label).meta) validateLanguageMetadata(source, discovered ? undefined : languages, label);
  return { languages, replace: discovered };
}

// Only explicit calendar consumers may use preview time. Never replace Date
// globally: media, input timestamps, and elapsed timers must remain real-time.
function calendarEdits(code, label) {
  const edits = [];
  let usesCalendar = false;
  const tree = parseJs(code, { sourceType: 'unambiguous', allowReturnOutsideFunction: true });
  const freshDate = node => node?.type === 'NewExpression' && memberPath(node.callee) === 'Date' && node.arguments.length === 0;
  const timestamp = node => node?.type === 'CallExpression' && node.arguments.length === 0 &&
    (memberPath(node.callee) === 'Date.now' ||
      (property(node.callee) === 'getTime' && freshDate(node.callee.object)));
  const replace = (node, value) => {
    usesCalendar = true;
    edits.push({ start: node.start, end: node.end, value });
  };
  walk(tree, node => {
    if (node.type === 'MemberExpression' && memberPath(node) === 'window.__mip.calendarClock') usesCalendar = true;
    if (node.type !== 'CallExpression') return;
    const method = property(node.callee);
    if (['toLocaleDateString', 'toDateString', 'getFullYear', 'getMonth', 'getDate', 'getDay'].includes(method) && freshDate(node.callee.object)) {
      replace(node.callee.object, 'window.__mip.calendarClock.now()');
    }
    if (memberPath(node.callee) === 'resolveSipEffectiveDate') {
      const base = node.arguments[0];
      if (timestamp(base)) replace(base, 'window.__mip.calendarClock.now().getTime()');
      else if (!code.slice(base?.start, base?.end).includes('calendarClock')) {
        fail(`${label}: SIP calendar base needs review; pass window.__mip.calendarClock.now().getTime() to resolveSipEffectiveDate. Elapsed timers must retain real time.`);
      }
    }
    const formatter = node.callee.object;
    if (method === 'format' && ['NewExpression', 'CallExpression'].includes(formatter?.type) &&
      memberPath(formatter.callee) === 'Intl.DateTimeFormat' && freshDate(node.arguments[0])) {
      const options = formatter.arguments[1];
      const fields = options?.type === 'ObjectExpression' ? options.properties.map(item => item.key?.name ?? item.key?.value) : [];
      // An explicit calendar-only format is safe; mixed clock-time formats
      // need source review because the preview anchor is local noon.
      if ((!options || fields.some(field => ['dateStyle', 'year', 'month', 'day', 'weekday'].includes(field))) &&
        !fields.some(field => ['timeStyle', 'hour', 'minute', 'second', 'timeZone'].includes(field))) {
        replace(node.arguments[0], 'window.__mip.calendarClock.now()');
      }
    }
    // A date stored in a variable or passed to an arbitrary formatter cannot
    // safely be classified as calendar-only without inspecting its consumers.
  });
  return { edits, usesCalendar };
}

function prepareEndCardCalendar(source, label) {
  const edits = [];
  let usesCalendar = false;
  let insertion;
  walk(parseHtml(source, { sourceCodeLocationInfo: true }), node => {
    const attrs = Object.fromEntries((node.attrs || []).map(attr => [attr.name, attr.value]));
    const location = node.sourceCodeLocation;
    if (node.tagName !== 'script' || attrs.src || !location?.endTag ||
      (attrs.type && !/^(?:module|(?:text|application)\/javascript)$/.test(attrs.type))) return;
    const start = location.startTag.endOffset;
    const code = source.slice(start, location.endTag.startOffset);
    const result = calendarEdits(code, label);
    usesCalendar ||= result.usesCalendar;
    insertion ??= location.startOffset;
    for (const edit of result.edits) edits.push({ ...edit, start: start + edit.start, end: start + edit.end });
  });
  if (usesCalendar) {
    edits.push({ start: insertion, end: insertion, value: '<script>window.__mip=window.__mip||{};window.__mip.calendarClock=window.parent.__mip.calendarClock;</script>' });
  }
  return { source: editsTo(source, edits), usesCalendar };
}

function walk(node, visit, parent = null, field = null) {
  if (node === null || node === undefined) return;
  visit(node, parent, field);
  if (typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parentNode' || key === 'loc' || key === 'sourceCodeLocation') continue;
    if (Array.isArray(value)) value.forEach(child => walk(child, visit, node, key));
    else if (value && typeof value === 'object') walk(value, visit, node, key);
  }
}

function editsTo(source, edits) {
  return edits.sort((a, b) => b.start - a.start).reduce(
    (text, edit) => text.slice(0, edit.start) + edit.value + text.slice(edit.end), source,
  );
}

export function decodeBase64(payload, label) {
  if (!payload || payload.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) {
    fail(`${label}: invalid or empty Base64 payload`);
  }
  const bytes = Buffer.from(payload, 'base64');
  if (!bytes.length || bytes.toString('base64') !== payload) fail(`${label}: noncanonical Base64 payload`);
  return bytes;
}

function checkNavigation(text, label) {
  if (text.includes('window.' + 'open')) fail(`${label}: forbidden browser navigation`);
  if (/clickTag1|click[-_]?through/i.test(text)) {
    fail(`${label}: reserved tracking name; use only the injected window.clickTag and neutral helper names such as openDestination`);
  }
}

function property(node) {
  return node?.computed ? staticString(node.property) : node?.property?.name;
}

function staticString(node) {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'BinaryExpression' && node.operator === '+') {
    const left = staticString(node.left), right = staticString(node.right);
    if (left !== undefined && right !== undefined) return left + right;
  }
}

function bridgeValue(node) {
  if (['MemberExpression', 'OptionalMemberExpression'].includes(node?.type) && property(node) === 'mraid') return true;
  if (['mraid', 'window.mraid', 'self.mraid', 'globalThis.mraid', 'parent.mraid', 'window.parent.mraid'].includes(memberPath(node))) return true;
  if (node?.type === 'LogicalExpression') return bridgeValue(node.left) || bridgeValue(node.right);
  if (node?.type === 'ConditionalExpression') return bridgeValue(node.consequent) || bridgeValue(node.alternate);
  if (node?.type === 'SequenceExpression') return bridgeValue(node.expressions.at(-1));
  if (node?.type === 'AssignmentExpression') return bridgeValue(node.right);
  return false;
}

function inspectTracking(tree, label, endCard) {
  const navigationBodies = [];
  walk(tree, node => {
    if (node.type === 'AssignmentExpression' && memberPath(node.left) === 'window.__mip.openDestination') navigationBodies.push(node.right);
  });
  walk(tree, (node, parent, field) => {
    const member = ['MemberExpression', 'OptionalMemberExpression'].includes(node.type);
    if (node.type === 'Identifier' && ['clickTag', 'mraid'].includes(node.name) &&
        !(field === 'property' && ['MemberExpression', 'OptionalMemberExpression'].includes(parent?.type) && !parent.computed)) {
      fail(`${label}: reserved bare/local tracking or bridge name ${node.name}; use the live window property`);
    }
    if (member && property(node) === 'clickTag') {
      const writing = (parent?.type === 'AssignmentExpression' && field === 'left') ||
        parent?.type === 'UpdateExpression' || (parent?.type === 'UnaryExpression' && parent.operator === 'delete');
      if (writing || endCard || memberPath(node.object) !== 'window') {
        fail(`${label}: only the parent may read the injected window.clickTag; assignments and child copies are forbidden`);
      }
    }
    if (node.type === 'ObjectProperty' && ['clickTag', 'mraid'].includes(node.key?.name ?? staticString(node.key))) {
      fail(`${label}: reserved tracking/bridge property creation or destructuring is forbidden`);
    }
    if (member && property(node) === 'open' && bridgeValue(node.object)) {
      if (endCard || !navigationBodies.some(body => node.start >= body.start && node.end <= body.end)) {
        fail(`${label}: MRAID navigation belongs only to the parent's approved raw handler; delegate through the shared activation function`);
      }
    }
    if ((node.type === 'VariableDeclarator' && bridgeValue(node.init)) ||
        (node.type === 'AssignmentExpression' && bridgeValue(node.right)) ||
        (node.type === 'AssignmentPattern' && bridgeValue(node.right)) ||
        (node.type === 'ObjectProperty' && bridgeValue(node.value)) ||
        (node.type === 'ReturnStatement' && bridgeValue(node.argument))) {
      fail(`${label}: cached MRAID bridge alias; read window.mraid live and bind lifecycle removal methods to their registering instance`);
    }
    if (node.type === 'VariableDeclarator' && node.id?.type === 'ObjectPattern' &&
        node.id.properties.some(item => (item.key?.name ?? staticString(item.key)) === 'mraid')) {
      fail(`${label}: destructured MRAID bridge alias is forbidden`);
    }
    if (member && property(node) === 'mraid' &&
        ((parent?.type === 'AssignmentExpression' && field === 'left') || parent?.type === 'UpdateExpression')) {
      fail(`${label}: do not assign or forward the host bridge`);
    }
    if (!['CallExpression', 'OptionalCallExpression'].includes(node.type)) return;
    const callee = memberPath(node.callee);
    if (endCard && /(?:^|\.)__mip\.activateDestination$/.test(callee) &&
        (!['parent.__mip.activateDestination', 'window.parent.__mip.activateDestination'].includes(callee) || node.arguments.length)) {
      fail(`${label}: delegate with parent.__mip.activateDestination() and no destination arguments`);
    }
    if (['Object.defineProperty', 'Reflect.defineProperty', 'Reflect.set', 'Reflect.deleteProperty'].includes(callee) &&
        ['clickTag', 'mraid'].includes(staticString(node.arguments[1]))) {
      fail(`${label}: reflective tracking/bridge writes are forbidden`);
    }
    if (endCard && (/(?:^|\.)mraid\.open$/.test(callee) || /(?:^|\.)__mip\.openDestination$/.test(callee))) {
      fail(`${label}: internal offer buttons must delegate to parent.__mip.activateDestination() without local logging or destination handling`);
    }
    if (endCard && callee === 'console.log' && staticString(node.arguments[0]) === 'CTA clicked') {
      fail(`${label}: CTA logging belongs to the parent's shared activation handler`);
    }
  });
}

// Compare parsed executable code, not comments that merely contain guard text.
const rawDestination = `function handleMraidOpen() {
  var injectedUrl = window.clickTag;
  var destinationUrl = typeof injectedUrl === "string" ? injectedUrl.trim() : "";
  try {
    if (window.mraid && typeof window.mraid.open === "function" &&
        typeof window.isMraidUsable === "function" && window.isMraidUsable(window.mraid)) {
      window.mraid.open(destinationUrl);
    }
  } catch (error) { console.error("mraid.open failed", error); }
}`;
function structural(node) {
  if (Array.isArray(node)) return node.map(structural);
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(Object.entries(node)
    .filter(([key]) => !['start', 'end', 'loc', 'extra', 'leadingComments', 'trailingComments', 'innerComments'].includes(key))
    .map(([key, value]) => [key, structural(value)]));
}
const expectedDestination = JSON.stringify(structural(parseJs(`(${rawDestination})`).program.body[0].expression));
function checkRawDestination(tree, label, required = false) {
  let count = 0;
  walk(tree, node => {
    if (node.type !== 'AssignmentExpression' || memberPath(node.left) !== 'window.__mip.openDestination') return;
    count++;
    if (JSON.stringify(structural(node.right)) !== expectedDestination) {
      fail(`${label}: raw destination handler must use the approved live window.mraid guards, injected tag normalization, explicit argument and try/catch`);
    }
  });
  if (required && count !== 1) fail(`${label}: one executable raw live MRAID destination handler is required`);
}

function inspectJs(code, label, inspectString, inlineHandler = false, sourceType = 'unambiguous', endCard = false) {
  checkNavigation(code, label);
  let tree;
  try { tree = parseJs(code, { sourceType, plugins: ['jsx'], allowReturnOutsideFunction: inlineHandler }); }
  catch (error) { fail(`${label}: cannot validate JavaScript: ${error.message}`); }
  inspectTracking(tree, label, endCard);
  checkRawDestination(tree, label);
  // Navigation destinations are not media requests. Preserve supplied URL
  // literals in MRAID arguments and destination variables.
  const destinations = new WeakSet();
  const markDestination = node => {
    if (node?.type === 'StringLiteral' || node?.type === 'TemplateElement') destinations.add(node);
    if (node?.type === 'TemplateLiteral') node.quasis.forEach(markDestination);
    if (node?.type === 'LogicalExpression') { markDestination(node.left); markDestination(node.right); }
    if (node?.type === 'ConditionalExpression') { markDestination(node.consequent); markDestination(node.alternate); }
  };
  walk(tree, node => {
    if (node.type === 'AssignmentExpression' && /^(?:(?:window|self|globalThis)\.)?(?:clickTag|clickTarget|destinationUrl)$/.test(memberPath(node.left))) markDestination(node.right);
    if (node.type === 'VariableDeclarator' && /^(?:clickTag|clickTarget|destinationUrl)$/.test(node.id?.name)) markDestination(node.init);
    if (node.type === 'StringLiteral') inspectString(node.value, node, destinations.has(node));
    if (node.type === 'TemplateElement') inspectString(node.value.cooked ?? node.value.raw, node, destinations.has(node));
    if (node.type === 'ImportDeclaration' && /\.html?(?:\?|$)/i.test(node.source.value) && !node.source.value.endsWith('?endcard')) {
      fail(`${label}: raw embedded HTML import; use .html?endcard for build-time encoding`);
    }
    if (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression') {
      const prop = property(node);
      if (prop === 'open' && ['window', 'self', 'globalThis', 'top', 'parent'].includes(node.object?.name)) {
        fail(`${label}: forbidden browser navigation`);
      }
    }
    if (node.type === 'AssignmentExpression' && /(?:^|\.)location(?:\.|$)/.test(memberPath(node.left))) {
      fail(`${label}: browser location navigation is forbidden`);
    }
    if (node.type === 'CallExpression' || node.type === 'NewExpression') {
      const callee = memberPath(node.callee);
      if (/(?:^|\.)mraid\.open$/.test(callee)) markDestination(node.arguments[0]);
      if (/(?:^|\.)mraid\.open$/.test(callee) && node.arguments.length === 0) {
        fail(`${label}: MRAID navigation requires an explicit destination argument`);
      }
      if (/(?:^|\.)(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|Worker|SharedWorker|importScripts)$/.test(callee) || /serviceWorker\.register$/.test(callee)) {
        fail(`${label}: runtime external-resource API ${callee} is forbidden`);
      }
      if (/^(?:(?:window|self|globalThis)\.)?(?:open|btoa)$/.test(callee) || /(?:^|\.)location\.(?:assign|replace)$/.test(callee)) {
        fail(`${label}: runtime HTML encoding or browser navigation is forbidden (${callee})`);
      }
    }
    if (node.type === 'ImportExpression' || node.callee?.type === 'Import') fail(`${label}: runtime imports are forbidden`);
  });
}

function memberPath(node) {
  if (node?.type === 'Identifier') return node.name;
  if (['MemberExpression', 'OptionalMemberExpression'].includes(node?.type)) return `${memberPath(node.object)}.${property(node)}`;
  return '';
}

function dataReference(value, label, documents, depth) {
  if (depth > 8) fail(`${label}: excessive nested documents/assets`);
  const match = /^data:([^;,]+)(?:;charset=[^;,]+)?;base64,([^#]*)(?:#.*)?$/i.exec(value);
  if (!match) fail(`${label}: assets must use nonempty Base64 data URLs`);
  const bytes = decodeBase64(match[2], label);
  const mime = match[1].toLowerCase();
  if (mime === 'text/html') {
    if (depth > 8) fail(`${label}: excessive nested documents`);
    const html = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    if (!htmlDocument.test(html)) fail(`${label}: encoded end card is not an HTML document`);
    if (documents && documents.get(value) !== html) fail(`${label}: encoded end card does not match its build-time document`);
    validateHtml(html, { label: `${label} (decoded end card)`, depth: depth + 1 });
  } else if (mime === 'image/svg+xml') {
    validateHtml(new TextDecoder('utf-8', { fatal: true }).decode(bytes), { label: `${label} (decoded SVG)`, depth: depth + 1, svg: true });
  } else if (/^(?:text\/|application\/(?:javascript|json|xml))/.test(mime)) {
    fail(`${label}: unsupported embedded executable/text asset ${mime}`);
  }
}

function inspectValue(value, label, documents, depth, destination = false) {
  checkNavigation(value, label);
  if (htmlDocument.test(value)) fail(`${label}: raw embedded HTML document; use .html?endcard`);
  if (!destination && value.length >= 16 && value.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    // Inspect plain encoded HTML constants too, without interpreting binary media.
    const decoded = Buffer.from(value, 'base64');
    if (htmlDocument.test(decoded.toString('utf8'))) {
      dataReference(`data:text/html;base64,${value}`, label, documents, depth);
    }
  }
  if (value.startsWith('data:')) dataReference(value, label, documents, depth);
  else if (!destination && (mediaExtension.test(value) || (/^(?:https?:|wss?:|\/\/)/i.test(value) && !namespaces.has(value)))) {
    // React includes non-resource diagnostic links; resource attributes are checked separately.
    if (!value.startsWith('https://react.dev/errors/')) fail(`${label}: non-inlined resource ${value.slice(0, 120)}`);
  }
}

function validateUrlTokens(text, label, documents, depth) {
  // Match the host checker's case-insensitive scan, including JavaScript,
  // comments, and strings. A URL constructor call can be mistaken for CSS.
  for (const match of text.matchAll(/url\s*\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)) {
    const value = (match[1] ?? match[2] ?? match[3]).trim();
    if (!value.startsWith('#') && !value.startsWith('data:')) {
      fail(`${label}: non-inlined CSS-style URL token: ${match[0].slice(0, 120)}. For JavaScript URL construction, use Reflect.construct(URL, [value]) to avoid the host's CSS scan; media must still be Base64-inlined.`);
    }
    if (!value.startsWith('#')) dataReference(value, label, documents, depth);
  }
}

function validateCss(css, label, documents, depth) {
  if (/@import\b/i.test(css)) fail(`${label}: CSS imports must be inlined`);
  validateUrlTokens(css, label, documents, depth);
  for (const match of css.matchAll(/(["'])(.*?)\1/g)) {
    if (!match[2].startsWith('#')) inspectValue(match[2], label, documents, depth);
  }
}

export function validateHtml(html, { label = 'creative', main = false, documents, depth = 0, svg = false } = {}) {
  if (!svg) validateLanguageMetadata(html, undefined, label);
  checkNavigation(html, label);
  validateUrlTokens(html, label, documents, depth);
  const tree = parseHtml(html, { sourceCodeLocationInfo: true });
  const scripts = [];
  walk(tree, node => {
    if (!node.tagName) return;
    const attrs = Object.fromEntries((node.attrs || []).map(attr => [attr.name, attr.value]));
    if (node.tagName === 'script') {
      scripts.push(node);
      if (attrs.src && attrs.src !== 'mraid.js') fail(`${label}: script must be inlined: ${attrs.src}`);
      const code = node.childNodes?.map(child => child.value || '').join('') || '';
      if (!attrs.type || /^(?:module|(?:text|application)\/javascript)$/.test(attrs.type)) {
        if (code.trim()) {
          inspectJs(code, label, (value, _node, destination) => inspectValue(value, label, documents, depth, destination), false, attrs.type === 'module' ? 'module' : 'script', !main);
          if (calendarEdits(code, label).edits.length) fail(`${label}: calendar content bypasses the shared preview clock; use window.__mip.calendarClock.now() (or import the shared singleton in gameplay).`);
        }
      } else if (code.trim()) {
        let payload;
        try { payload = JSON.parse(code); }
        catch { fail(`${label}: unsupported script payload`); }
        const inspectJson = (value, field = '') => {
          if (typeof value === 'string') {
            // SIP builder labels describe the original uploaded files; they
            // are not runtime resource URLs. Actual assets remain validated.
            const fileLabel = attrs.id === 'sip-builder-config' && attrs.type === 'application/json'
              && /^(?:videos\.(?:portrait|landscape)\.name|dynamicTexts\.\d+\.font\.fileName)$/.test(field)
              && !/[\\/:]/.test(value) && mediaExtension.test(value);
            inspectValue(value, `${label} (${field})`, documents, depth, fileLabel);
          } else if (value && typeof value === 'object') {
            for (const [key, item] of Object.entries(value)) inspectJson(item, field ? `${field}.${key}` : key);
          }
        };
        inspectJson(payload);
      }
    }
    if (node.tagName === 'base' || (node.tagName === 'meta' && attrs['http-equiv']?.toLowerCase() === 'refresh')) fail(`${label}: base/refresh navigation is forbidden`);
    if (node.tagName === 'style') validateCss(node.childNodes.map(child => child.value || '').join(''), label, documents, depth);
    for (const [name, value] of Object.entries(attrs)) {
      if (name === 'srcdoc') fail(`${label}: raw embedded HTML srcdoc; decode a build-time end-card import at runtime`);
      if (name === 'style') validateCss(value, label, documents, depth);
      if (name.startsWith('on')) inspectJs(value, label, (item, _node, destination) => inspectValue(item, label, documents, depth, destination), true, 'script', !main);
      if (['src', 'href', 'xlink:href', 'poster', 'data', 'action', 'formaction', 'background'].includes(name)) {
        if (node.tagName === 'script' && name === 'src' && value === 'mraid.js') continue;
        if (value.startsWith('#')) continue;
        dataReference(value, label, documents, depth);
      }
      if (name === 'srcset') {
        // A Base64 URL contains a comma; split on the comma AFTER each candidate.
        let rest = value.trim();
        while (rest) {
          const candidate = /^(data:[^;,\s]+;base64,[A-Za-z0-9+/=]+)(?:\s+[\d.]+[wx])?\s*(?:,\s*|$)/.exec(rest);
          if (!candidate) fail(`${label}: srcset must contain only inlined candidates`);
          dataReference(candidate[1], label, documents, depth);
          rest = rest.slice(candidate[0].length);
        }
        if (!value.trim()) fail(`${label}: empty srcset`);
      }
    }
  });
  if (main) {
    if (scripts[0]?.attrs.find(attr => attr.name === 'src')?.value !== 'mraid.js') fail(`${label}: mraid.js must remain the first script`);
    const raw = scripts[2];
    if (!raw || raw.attrs.some(attr => ['src', 'type'].includes(attr.name))) fail(`${label}: keep destination handling in the second raw inline script`);
    checkRawDestination(parseJs(raw.childNodes.map(child => child.value || '').join('')), label, true);
    for (const required of ['window.__mip.openDestination = function handleMraidOpen()', 'window.isMraidUsable(window.mraid)', 'window.mraid.open(destinationUrl)', 'window.mraid.getState() === "loading"']) {
      if (!html.includes(required)) fail(`${label}: required raw MRAID implementation missing: ${required}`);
    }
  }
}

export function validateOutput(html, documents) {
  const bytes = Buffer.byteLength(html, 'utf8');
  if (bytes > MAX_BYTES) {
    const largest = [...html.matchAll(/data:([^;,]+);base64,([A-Za-z0-9+/=]+)/g)]
      .map(match => ({ mime: match[1], bytes: Buffer.byteLength(match[0]) }))
      .sort((a, b) => b.bytes - a.bytes).slice(0, 5)
      .map(asset => `${asset.mime}: ${formatMB(asset.bytes)} encoded`).join('; ');
    fail(`final HTML is ${formatMB(bytes)} (${bytes} bytes); limit is ${formatMB(MAX_BYTES)} (${MAX_BYTES} bytes). Preserve originals, optimize the largest media, and rebuild to <= ${formatMB(TARGET_BYTES)}. Largest payloads: ${largest || 'no media payloads'}`);
  }
  validateHtml(html, { label: 'final HTML', main: true, documents });
  return bytes;
}

async function mediaUrl(file, watch) {
  watch(file);
  const mime = mimeTypes[path.extname(file).toLowerCase()];
  if (!mime) fail(`unsupported media type: ${file}`);
  const bytes = await fs.readFile(file);
  if (!bytes.length) fail(`empty asset: ${file}`);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

function base64SvgUrls(text) {
  const convert = value => `data:image/svg+xml;base64,${Buffer.from(decodeURIComponent(value.slice(value.indexOf(',') + 1))).toString('base64')}`;
  return text.replace(/(["'])(data:image\/svg\+xml,[\s\S]*?)\1/gi, (_match, quote, value) => `${quote}${convert(value)}${quote}`)
    .replace(/data:image\/svg\+xml,[^\s)"'<>]+/gi, convert);
}

// Compatibility changes apply only to imported end cards, before inspection.
// Edit source ranges rather than reserializing the document or replacing text
// inside JavaScript strings/comments. Never write these changes back to disk.
function compatibleEndCard(source) {
  const edits = [];
  walk(parseHtml(source, { sourceCodeLocationInfo: true }), node => {
    if (!node.tagName) return;
    const location = node.sourceCodeLocation;
    if (node.tagName === 'source' && node.parentNode?.tagName === 'video') {
      const emptySrc = node.attrs.find(attr => attr.name === 'src' && attr.value === '');
      const range = location?.attrs?.src;
      if (emptySrc && range) edits.push({ start: range.startOffset, end: range.endOffset, value: '' });
    }
  });
  return editsTo(source, edits);
}

function checkCompatibilityPlan(plan, label) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan) ||
      Object.keys(plan).some(key => !['sourceSha256', 'replacements'].includes(key)) ||
      !/^[a-f0-9]{64}$/.test(plan.sourceSha256) || !Array.isArray(plan.replacements) || !plan.replacements.length) {
    fail(`${label}: compatibility needs a reviewed sourceSha256 and nonempty replacements`);
  }
  for (const edit of plan.replacements) {
    if (!edit || Object.keys(edit).some(key => !['kind', 'find', 'replace'].includes(key)) ||
        !['startup', 'cta', 'visibility'].includes(edit.kind) ||
        typeof edit.find !== 'string' || !edit.find.trim() ||
        typeof edit.replace !== 'string' || !edit.replace.trim() || edit.find === edit.replace ||
        /<\/?script\b/i.test(edit.replace)) {
      fail(`${label}: compatibility replacements must be exact reviewed startup, cta, or visibility statements`);
    }
  }
}

// No automatic rewriting of unknown SIP engines. A reviewed plan is pinned to
// the original bytes, edits complete JS statements only, and still runs through
// every ordinary end-card validator. It never writes or creates an HTML file.
export function prepareEndCardCompatibility(source, label, plan) {
  if (plan === undefined) return source;
  checkCompatibilityPlan(plan, label);
  if (createHash('sha256').update(source, 'utf8').digest('hex') !== plan.sourceSha256) {
    fail(`${label}: compatibility source changed; review the original HTML and adapter before updating its hash`);
  }
  const scripts = [];
  walk(parseHtml(source, { sourceCodeLocationInfo: true }), node => {
    const attrs = Object.fromEntries((node.attrs || []).map(attr => [attr.name, attr.value]));
    const location = node.sourceCodeLocation;
    if (node.tagName !== 'script' || 'src' in attrs || !location?.endTag ||
        'data-mip-standalone-runtime' in attrs ||
        (attrs.type && !/^(?:module|(?:text|application)\/javascript)$/.test(attrs.type))) return;
    const start = location.startTag.endOffset;
    const code = source.slice(start, location.endTag.startOffset);
    const boundaries = new Set();
    walk(parseJs(code, { sourceType: 'unambiguous' }), part => {
      if (/(?:Statement|Declaration)$/.test(part?.type)) boundaries.add(`${part.start}:${part.end}`);
    });
    scripts.push({ start, code, boundaries });
  });
  const edits = [];
  for (const replacement of plan.replacements) {
    const matches = [];
    for (const script of scripts) {
      for (let offset = script.code.indexOf(replacement.find); offset !== -1;
        offset = script.code.indexOf(replacement.find, offset + 1)) {
        const end = offset + replacement.find.length;
        if (script.boundaries.has(`${offset}:${end}`)) {
          matches.push({ start: script.start + offset, end: script.start + end, value: replacement.replace });
        }
      }
    }
    if (matches.length !== 1) fail(`${label}: ${replacement.kind} compatibility statement must match exactly once (found ${matches.length})`);
    const edit = matches[0];
    if (edits.some(other => edit.start < other.end && other.start < edit.end)) fail(`${label}: overlapping compatibility edits`);
    // Media payloads/references embedded in scripts must survive exactly too.
    const media = code => {
      const values = [];
      walk(parseJs(code, { sourceType: 'unambiguous', allowReturnOutsideFunction: true }), node => {
        const value = node?.type === 'StringLiteral' ? node.value : node?.type === 'TemplateElement' ? node.value.raw : null;
        if (value !== null && (/data:/i.test(value) || mediaExtension.test(value))) values.push(value);
      });
      return JSON.stringify(values.sort());
    };
    if (media(replacement.find) !== media(replacement.replace)) fail(`${label}: compatibility edits must preserve media payloads and references`);
    edits.push(edit);
  }
  return editsTo(source, edits);
}

// Explicit opt-in for a SIP that must also run as a standalone creative.
// Only the exact validated project engine may be replaced; the marker is not
// an exemption for arbitrary scripts, navigation, media, or tracking code.
export function standaloneMraidRuntime(shell) {
  const scripts = [...shell.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1].trim());
  if (scripts.length < 2) fail('Standalone SIP runtime needs the project raw readiness and destination scripts');
  for (const script of scripts.slice(0, 2)) inspectJs(script, 'standalone SIP runtime', value => checkNavigation(value, 'standalone SIP runtime'));
  checkRawDestination(parseJs(scripts[1]), 'standalone SIP runtime', true);
  return `${scripts[0]}\n${scripts[1]}\nwindow.__sipActivate = function () {\n  console.log("CTA clicked");\n  window.__mip.openDestination();\n};\nwindow.__sipReady = function (callback) { return window.__mip.ready(callback); };`;
}

async function prepareStandaloneSip(source, label, watch) {
  const marked = [];
  walk(parseHtml(source, { sourceCodeLocationInfo: true }), node => {
    if (node.attrs?.some(attr => attr.name === 'data-mip-standalone-runtime')) marked.push(node);
  });
  if (!marked.length) return source;
  const node = marked[0];
  const location = node.sourceCodeLocation;
  if (marked.length !== 1 || node.tagName !== 'script' || node.attrs.length !== 1 ||
      node.attrs[0].value !== 'v1' || !location?.endTag) {
    fail(`${label}: expected one inline script with only data-mip-standalone-runtime="v1"`);
  }
  const shellFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../index.html');
  watch(shellFile);
  const expected = standaloneMraidRuntime(await fs.readFile(shellFile, 'utf8'));
  const normalize = value => value.replaceAll('\r\n', '\n').trim();
  const runtime = source.slice(location.startTag.endOffset, location.endTag.startOffset);
  if (normalize(runtime) !== normalize(expected)) {
    fail(`${label}: standalone SIP runtime differs from the approved project engine; review and synchronize it before embedding. Arbitrary marked code is never discarded.`);
  }
  const delegation = `<script>window.__sipActivate = function () { parent.__mip.activateDestination(); };\nwindow.__sipReady = function (callback) { return parent.__mip.ready(callback); };</script>`;
  return editsTo(source, [{ start: location.startOffset, end: location.endOffset, value: delegation }]);
}

// Usage: import endCardHtml from './endcard.html?endcard';
// Feed endCardHtml to the existing iframe's srcDoc. The generated module holds
// only Base64 and decodes UTF-8 at runtime; the source document stays editable.
export async function packageEndCard(file, watch = () => {}, { languages = 'auto', compatibility } = {}) {
  watch(file);
  const original = await fs.readFile(file, 'utf8');
  const prepared = prepareEndCardCompatibility(original, file, compatibility);
  const supplied = await prepareStandaloneSip(prepared, file, watch);
  const { source, usesCalendar } = prepareEndCardCalendar(compatibleEndCard(supplied), file);
  const edits = [];
  const pending = [];
  const local = value => {
    if (/^(?:[a-z]+:|\/\/|\/)/i.test(value)) fail(`${file}: end-card assets must be local relative files or Base64: ${value.slice(0, 100)}`);
    return path.resolve(path.dirname(file), decodeURIComponent(value.split(/[?#]/)[0]));
  };
  const inlineUrl = async value => value.startsWith('data:') || value.startsWith('#') ? value : mediaUrl(local(value), watch);
  const tree = parseHtml(source, { sourceCodeLocationInfo: true });
  walk(tree, node => {
    if (!node.tagName) return;
    if (node.tagName === 'script' && !node.attrs.some(attr => attr.name === 'src')) {
      const location = node.sourceCodeLocation;
      const scriptType = node.attrs.find(attr => attr.name === 'type')?.value;
      if (location?.endTag && (!scriptType || /^(?:module|(?:text|application)\/javascript)$/.test(scriptType))) {
        const script = source.slice(location.startTag.endOffset, location.endTag.startOffset);
        inspectJs(script, file, (value, literal, destination) => {
          if (!destination && !value.startsWith('data:') && mediaExtension.test(value)) {
            if (literal.type !== 'StringLiteral') fail(`${file}: use a static string for end-card media references`);
            pending.push(inlineUrl(value).then(url => edits.push({ start: location.startTag.endOffset + literal.start, end: location.startTag.endOffset + literal.end, value: JSON.stringify(url) })));
          }
        }, false, 'unambiguous', true);
      }
    }
    for (const attr of node.attrs || []) {
      if (!['src', 'href', 'poster', 'background', 'xlink:href'].includes(attr.name)) continue;
      if (node.tagName === 'script' && attr.value === 'mraid.js') continue;
      if (attr.value.startsWith('data:') || attr.value.startsWith('#')) continue;
      const location = node.sourceCodeLocation?.attrs?.[attr.name];
      if (!location) continue;
      // Supplied HTML must already contain its own scripts/styles. Never silently
      // alter script execution order or stylesheet semantics during packaging.
      if (node.tagName === 'script' || node.tagName === 'link') fail(`${file}: inline end-card scripts/styles before packaging`);
      pending.push(inlineUrl(attr.value).then(value => edits.push({ start: location.startOffset, end: location.endOffset, value: `${attr.name}="${value}"` })));
    }
  });
  // CSS asset references are safe to replace without reserializing the document.
  for (const match of source.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/gi)) {
    const value = (match[1] ?? match[2] ?? match[3]).trim();
    if (!value.startsWith('data:') && !value.startsWith('#')) pending.push(inlineUrl(value).then(url => edits.push({ start: match.index, end: match.index + match[0].length, value: `url('${url}')` })));
  }
  await Promise.all(pending);
  const languageOptions = endCardLanguageOptions(source, file, languages);
  const html = prepareLanguageMetadata(base64SvgUrls(editsTo(source, edits)), languageOptions.languages, { label: file, replace: languageOptions.replace });
  validateHtml(html, { label: file });
  const url = `data:text/html;base64,${Buffer.from(html).toString('base64')}`;
  if (decodeBase64(url.split(',')[1], file).toString('utf8') !== html) fail(`${file}: end-card round-trip mismatch`);
  return { html, url, usesCalendar, languages: languageOptions.languages };
}

// Inspect inactive source too: removing an import must not hide legacy tracking.
async function inspectSourceFiles(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await inspectSourceFiles(file);
    else if (/\.[cm]?[jt]sx?$/.test(entry.name) && entry.name !== 'base64Packaging.js') {
      inspectJs(await fs.readFile(file, 'utf8'), file, value => {
        checkNavigation(value, file);
        if (htmlDocument.test(value)) fail(file + ': raw embedded HTML document; use .html?endcard');
      });
    }
  }
}

export function base64Packaging(languageConfig = {}) {
  if (!languageConfig || typeof languageConfig !== 'object' || Array.isArray(languageConfig) ||
      Object.keys(languageConfig).some(key => !['gameplay', 'endScenes', 'endSceneCompatibility'].includes(key))) {
    fail('packaging configuration: expected gameplay, endScenes, and endSceneCompatibility options in vite.config.js');
  }
  const automaticGameplay = (languageConfig.gameplay ?? 'auto') === 'auto';
  let gameplayLanguages = automaticGameplay ? ['en'] : languageList(languageConfig.gameplay, 'gameplay');
  const configuredScenes = languageConfig.endScenes ?? {};
  if (typeof configuredScenes !== 'object' || Array.isArray(configuredScenes)) fail('endScenes must map source paths to language arrays');
  const endSceneLanguages = new Map();
  const configuredCompatibility = languageConfig.endSceneCompatibility ?? {};
  if (typeof configuredCompatibility !== 'object' || Array.isArray(configuredCompatibility)) {
    fail('endSceneCompatibility must map original source paths to reviewed compatibility plans');
  }
  const endSceneCompatibility = new Map();
  const documents = new Map();
  let config;
  let rawScripts;
  let resolveImport;
  let watchImport = () => {};
  const refreshGameplayLanguages = async html => {
    if (automaticGameplay) {
      const found = await discoverGameplayLanguages(html, { root: config.root, resolve: resolveImport, watch: watchImport });
      gameplayLanguages = found.languages;
    }
  };
  return [
    {
      name: 'creative-base64-input',
      enforce: 'pre',
      configResolved(resolved) {
        config = resolved;
        endSceneCompatibility.clear();
        for (const [file, plan] of Object.entries(configuredCompatibility)) {
          if (!/\.html?$/i.test(file) || path.isAbsolute(file) || file.split(/[\\/]/).includes('..')) {
            fail(`endSceneCompatibility: use the existing project-relative HTML source path: ${file}`);
          }
          const absolute = path.resolve(config.root, file);
          if (endSceneCompatibility.has(absolute)) fail(`endSceneCompatibility: duplicate source path: ${file}`);
          checkCompatibilityPlan(plan, file);
          endSceneCompatibility.set(absolute, plan);
        }
        endSceneLanguages.clear();
        for (const [file, languages] of Object.entries(configuredScenes)) {
          if (!/\.html?$/i.test(file) || path.isAbsolute(file) || file.split(/[\\/]/).includes('..')) {
            fail(`endScenes: use a project-relative HTML source path: ${file}`);
          }
          const absolute = path.resolve(config.root, file);
          if (endSceneLanguages.has(absolute)) fail(`endScenes: duplicate source path: ${file}`);
          endSceneLanguages.set(absolute, languages === 'auto' ? 'auto' : languageList(languages, file));
        }
      },
      transformIndexHtml: {
        order: 'pre',
        async handler(html) {
          // Read source HTML, not Vite's injected HMR/client scripts.
          await refreshGameplayLanguages(await fs.readFile(path.join(config.root, 'index.html'), 'utf8'));
          return prepareLanguageMetadata(html, gameplayLanguages, { label: 'index.html', replace: true });
        },
      },
      async buildStart() {
        documents.clear();
        resolveImport = (source, importer) => this.resolve(source, importer);
        watchImport = file => this.addWatchFile(file);
        const shell = await fs.readFile(path.join(config.root, 'index.html'), 'utf8');
        await refreshGameplayLanguages(shell);
        rawScripts = [...shell.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]);
        for (const script of rawScripts) inspectJs(script, 'index.html', value => checkNavigation(value, 'index.html'));
        checkRawDestination(parseJs(rawScripts[1] || ''), 'index.html', true);
        await inspectSourceFiles(path.join(config.root, 'src'));
      },
      async load(id) {
        const [file, query = ''] = id.split('?');
        if (config.command === 'build' && mediaExtension.test(file) && /(?:^|&)(?:raw|no-inline|noinline)(?:&|$)/.test(query)) {
          fail(`${file}: multimedia must be Base64-inlined; raw/external media imports are forbidden`);
        }
        if (/\.html?$/i.test(file)) {
          if (query !== 'endcard') {
            if (query) fail(`${file}: raw embedded HTML import; use .html?endcard`);
            return null; // Vite owns the main shell.
          }
          const configuredLanguages = endSceneLanguages.get(path.resolve(file)) ?? 'auto';
          const { html, url, usesCalendar, languages } = await packageEndCard(file, dependency => this.addWatchFile(dependency), {
            languages: configuredLanguages, compatibility: endSceneCompatibility.get(path.resolve(file)),
          });
          if (languages.join(',') !== gameplayLanguages.join(',')) {
            fail(`${file}: end-scene languages (${languages.join(',')}) must match gameplay (${gameplayLanguages.join(',')}); review actual translations and vite.config.js language options`);
          }
          documents.set(url, html);
          const calendar = usesCalendar ? `import {calendarClock} from ${JSON.stringify(calendarModule)};window.__mip=window.__mip||{};window.__mip.calendarClock=calendarClock;` : '';
          // Keep this decoder shape recognizable to the external Base64 checker.
          return `${calendar}const packaged=${JSON.stringify(url)};const endSceneHtml=new TextDecoder().decode(Uint8Array.from(atob(packaged.split(",")[1]),c=>c.charCodeAt(0)));export default endSceneHtml;`;
        }
        // Vite may otherwise percent-encode SVG imports; force genuine Base64.
        if (config.command === 'build' && /\.svg$/i.test(file) && !query.includes('raw')) {
          return `export default ${JSON.stringify(await mediaUrl(file, dependency => this.addWatchFile(dependency)))};`;
        }
      },
      transform(code, id) {
        if (id.startsWith('\0') || id.includes('node_modules') || !/\.[cm]?[jt]sx?(?:\?|$)/.test(id)) return;
        inspectJs(code, id, value => {
          // Imports are resolved by Vite; final output checks their URLs.
          checkNavigation(value, id);
          if (htmlDocument.test(value)) fail(`${id}: raw embedded HTML document; use .html?endcard`);
        });
      },
      async handleHotUpdate({ server }) {
        const previous = gameplayLanguages.join(',');
        await refreshGameplayLanguages(await fs.readFile(path.join(config.root, 'index.html'), 'utf8'));
        if (gameplayLanguages.join(',') !== previous) {
          server.ws.send({ type: 'full-reload' });
          return [];
        }
      },
    },
    {
      name: 'creative-final-validation',
      apply: 'build',
      enforce: 'post',
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          if (Object.keys(bundle).length !== 1 || !bundle['index.html']) fail('production output must be exactly one self-contained index.html');
          const output = bundle['index.html'];
          // Vite's CSS/HTML SVG optimization uses percent encoding. Convert it
          // before validation; other non-Base64 assets remain errors.
          output.source = base64SvgUrls(String(output.source));
          const html = output.source;
          validateLanguageMetadata(html, gameplayLanguages, 'final HTML');
          for (const document of documents.values()) validateLanguageMetadata(document, gameplayLanguages, 'packaged end scene');
          for (const script of rawScripts) if (!html.includes(script)) fail('validator-visible raw MRAID scripts changed during bundling');
          const bytes = validateOutput(html, documents);
          this.info(`Validated ${formatMB(bytes)} / ${formatMB(MAX_BYTES)} maximum; ${documents.size} encoded end-card document(s).`);
          if (bytes > TARGET_BYTES) this.warn(`Optimize media toward ${formatMB(TARGET_BYTES)} for delivery headroom; current size is ${formatMB(bytes)}.`);
        },
      },
      async writeBundle() {
        const directory = path.resolve(config.root, config.build.outDir);
        const files = await fs.readdir(directory);
        if (files.length !== 1 || files[0] !== 'index.html') fail('output directory contains external files; remove public assets or import them for inlining');
        const html = await fs.readFile(path.join(directory, 'index.html'), 'utf8');
        validateLanguageMetadata(html, gameplayLanguages, 'written HTML');
        for (const script of rawScripts) if (!html.includes(script)) fail('written output changed the raw MRAID scripts');
        const bytes = validateOutput(html, documents);
        if ((await fs.stat(path.join(directory, 'index.html'))).size !== bytes) fail('written file byte count differs from the validated output');
        this.info(`Verified written index.html: ${formatMB(bytes)}.`);
      },
    },
  ];
}
