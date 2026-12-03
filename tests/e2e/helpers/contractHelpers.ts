import fs from 'fs';
import path from 'path';

export const REPO_ROOT = path.resolve(__dirname, '../../..');

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist']);

export interface ListRepoFilesOptions {
  extensions?: string[];
  recursive?: boolean;
}

export interface RazorpayViolation {
  file: string;
  line: number;
  text: string;
  reason: string;
}

export function repoPath(relativePath: string): string {
  const normalized = relativePath.replace(/^[\\/]+/, '');
  return path.resolve(REPO_ROOT, normalized);
}

export function repoFileExists(relativePath: string): boolean {
  return fs.existsSync(repoPath(relativePath));
}

export function readRepoFile(relativePath: string): string {
  return fs.readFileSync(repoPath(relativePath), 'utf8');
}

export function readRepoJson<T = unknown>(relativePath: string): T {
  return JSON.parse(readRepoFile(relativePath)) as T;
}

export function listRepoFiles(
  dirRelativePath: string,
  opts: ListRepoFilesOptions = {}
): string[] {
  const startDir = repoPath(dirRelativePath);
  if (!fs.existsSync(startDir)) {
    return [];
  }

  const recursive = opts.recursive ?? true;
  const extensions = opts.extensions?.map((ext) =>
    ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`
  );
  const results: string[] = [];

  const walk = (currentDir: string) => {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        if (recursive) {
          walk(path.join(currentDir, entry.name));
        }
        continue;
      }

      if (!entry.isFile()) continue;
      if (extensions && extensions.length > 0) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!extensions.includes(ext)) continue;
      }

      const rel = path.relative(REPO_ROOT, path.join(currentDir, entry.name)).replace(/\\/g, '/');
      results.push(rel);
    }
  };

  walk(startDir);
  return results.sort();
}

export function findRazorpayPackages(pkgJson?: Record<string, unknown>): string[] {
  const manifest = pkgJson ?? readRepoJson<Record<string, unknown>>('package.json');
  const depSections = [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ] as const;

  const matches = new Set<string>();
  for (const section of depSections) {
    const deps = manifest[section];
    if (!deps || typeof deps !== 'object') continue;
    for (const pkgName of Object.keys(deps as Record<string, unknown>)) {
      if (/razorpay/i.test(pkgName)) {
        matches.add(pkgName);
      }
    }
  }

  return Array.from(matches).sort();
}

const RAZORPAY_URL_REGEX =
  /(?:checkout\.razorpay\.com|api\.razorpay\.com|(?:https?:)?\/\/[^\s'"`<>]*razorpay|['"][^'"\n]*(?:\/razorpay|\brazorpay\/)[^'"\n]*['"]|`[^`]*(?:\/razorpay|\brazorpay\/)[^`]*`)/gi;
const RAZORPAY_MULTILINE_IMPORT_REGEX =
  /\b(?:import|export)\s+(?:type\s+)?(?:(?:[\w*\s,$\n\r]+|\{[^}{;]*\})[\w*\s,$\n\r]*?\s+from\s+)?['"`][^'"`\n\r;]*razorpay[^'"`\n\r;]*['"`]/gi;
const RAZORPAY_DYNAMIC_IMPORT_REGEX =
  /\bimport\s*\(\s*['"`][^'"`]*razorpay[^'"`]*['"`]\s*(?:,|\))/gi;
const RAZORPAY_REQUIRE_REGEX =
  /\brequire(?:\.resolve)?\s*\(\s*['"`][^'"`]*razorpay[^'"`]*['"`]\s*(?:,|\))/gi;
const RAZORPAY_KEY_REGEX =
  /(?:\b(?:vite_)?razorpay_[a-z0-9_]*\b|\bvite_razorpay[a-z0-9_]*\b|\brzp_(?:test|live)_[a-z0-9_]+\b|\bx-razorpay-[a-z0-9_-]+\b)/i;
const RAZORPAY_CAMELCASE_ID_REGEX = /\b(?:vite)?[Rr]azorpay[A-Z][a-zA-Z0-9]*\b/;
const RAZORPAY_SDK_REGEX =
  /(?:\b(?:window|globalThis)\s*\.\s*(?:[Rr]azorpay|RAZORPAY)\b|\bnew\s+(?:[Rr]azorpay|RAZORPAY)\b|\b(?:[Rr]azorpay|RAZORPAY)\s*\(|\b(?:[Rr]azorpay|RAZORPAY)\.(?:orders|payments|open|configure|subscriptions|refunds|invoices|customers|qrCodes|paymentLink)\b|\.(?:RAZORPAY|Razorpay)\b)/;
const RAZORPAY_CONFIG_OR_METHOD_REGEX = /(?:['"`]razorpay(?:[-_][a-z0-9_-]*)?['"`]|\brazorpay\s*:)/i;
const RAZORPAY_SHORTHAND_PROP_REGEX = /(?:\{|,)\s*(?:razorpay|Razorpay|RAZORPAY)\s*(?:,|\})/g;

const NEGATIVE_ASSERTION_PATTERNS: RegExp[] = [
  /\bexpect\s*\(\s*['"`]razorpay['"`]\s+in\s+[A-Za-z0-9_$.]+\s*\)\s*\.\s*(?:toBe\s*\(\s*false\s*\)|toEqual\s*\(\s*false\s*\)|toStrictEqual\s*\(\s*false\s*\)|toBeFalsy\s*\(\s*\)|not\s*\.\s*toBe\s*\(\s*true\s*\)|not\s*\.\s*toBeTruthy\s*\(\s*\))/gi,
  /\bexpect\s*\(\s*[A-Za-z0-9_$.]+\s*\)\s*\.\s*not\s*\.\s*(?:toContain|toContainEqual|toHaveProperty|toEqual|toBe)\s*\(\s*['"`]razorpay['"`]\s*\)/gi,
];

function blankPreservingNewlines(segment: string): string {
  return segment.replace(/[^\r\n]/g, ' ');
}

const EXPR_START_PRECEDING_CHARS = new Set([
  '',
  '=',
  '(',
  '[',
  ',',
  ':',
  ';',
  '!',
  '&',
  '|',
  '?',
  '{',
  '}',
  '~',
  '^',
]);

const EXPR_START_PRECEDING_WORDS = new Set([
  'return',
  'throw',
  'case',
  'typeof',
  'void',
  'delete',
  'in',
  'of',
  'await',
  'yield',
  'else',
  'do',
  'export',
  'default',
]);

type ScanMode =
  | { kind: 'js'; braceDepth: number }
  | { kind: 'template' }
  | { kind: 'jsx_tag'; angleDepth: number }
  | { kind: 'jsx_text' }
  | { kind: 'jsx_closing' };

function hasClosingRegexSlashOnLine(content: string, slashIdx: number): boolean {
  let inClass = false;
  for (let j = slashIdx + 1; j < content.length; j++) {
    const c = content[j];
    if (c === '\n' || c === '\r') return false;
    if (c === '\\') {
      j++;
      continue;
    }
    if (inClass) {
      if (c === ']') inClass = false;
      continue;
    }
    if (c === '[') {
      inClass = true;
      continue;
    }
    if (c === '/') {
      return true;
    }
  }
  return false;
}

function looksLikeJsxOpenTag(
  content: string,
  ltIdx: number
): { isJsx: boolean; isFragment: boolean } {
  const len = content.length;
  const next = ltIdx + 1 < len ? content[ltIdx + 1] : '';
  if (next === '>') {
    return { isJsx: true, isFragment: true };
  }
  if (!/[A-Za-z_$]/.test(next)) {
    return { isJsx: false, isFragment: false };
  }

  let pos = ltIdx + 2;
  while (pos < len && /[A-Za-z0-9_$.]/.test(content[pos])) {
    pos++;
  }
  while (pos < len && (content[pos] === ' ' || content[pos] === '\t' || content[pos] === '\r' || content[pos] === '\n')) {
    pos++;
  }
  if (pos >= len) {
    return { isJsx: false, isFragment: false };
  }

  const ch = content[pos];
  if (ch === '>') {
    return { isJsx: true, isFragment: false };
  }
  if (ch === '/' && pos + 1 < len && content[pos + 1] === '>') {
    return { isJsx: true, isFragment: false };
  }
  if (ch === ',') {
    return { isJsx: false, isFragment: false };
  }
  if (ch === '{' || ch === '<') {
    return { isJsx: true, isFragment: false };
  }
  if (/[A-Za-z_$]/.test(ch)) {
    if (content.startsWith('extends', pos)) {
      const afterExtends = pos + 7 < len ? content[pos + 7] : '';
      if (!/[A-Za-z0-9_$]/.test(afterExtends)) {
        return { isJsx: false, isFragment: false };
      }
    }
    let attrEnd = pos + 1;
    while (attrEnd < len && /[A-Za-z0-9_:-]/.test(content[attrEnd])) {
      attrEnd++;
    }
    while (
      attrEnd < len &&
      (content[attrEnd] === ' ' ||
        content[attrEnd] === '\t' ||
        content[attrEnd] === '\r' ||
        content[attrEnd] === '\n')
    ) {
      attrEnd++;
    }
    if (attrEnd >= len) {
      return { isJsx: false, isFragment: false };
    }
    const afterAttr = content[attrEnd];
    if (
      afterAttr === '=' ||
      afterAttr === '>' ||
      afterAttr === '/' ||
      afterAttr === '{' ||
      /[A-Za-z_$]/.test(afterAttr)
    ) {
      return { isJsx: true, isFragment: false };
    }
  }

  return { isJsx: false, isFragment: false };
}

function scanSourcePreservingLines(
  content: string,
  isSql: boolean,
  isJsx: boolean
): { stripped: string; codeOnly: string } {
  const outStripped: string[] = [];
  const outCodeOnly: string[] = [];
  const modeStack: ScanMode[] = [{ kind: 'js', braceDepth: 0 }];

  let i = 0;
  const len = content.length;
  let inSingle = false;
  let inDouble = false;
  let inRegex = false;
  let inRegexClass = false;
  let inBlockComment = false;
  let inLineComment = false;

  let atLineStart = true;
  let lastSigChar = '';
  let wasArrow = false;
  let currentWord = '';
  let lastWord = '';

  const flushWord = () => {
    if (currentWord.length > 0) {
      lastWord = currentWord;
      currentWord = '';
    }
  };

  const recordNonWordChar = (ch: string) => {
    const prevWasEq = lastSigChar === '=';
    flushWord();
    wasArrow = ch === '>' && prevWasEq;
    lastSigChar = ch;
    lastWord = '';
    atLineStart = false;
  };

  const isExprStart = (): boolean => {
    if (atLineStart) return true;
    if (wasArrow) return true;
    if (EXPR_START_PRECEDING_CHARS.has(lastSigChar)) return true;
    if (lastWord && EXPR_START_PRECEDING_WORDS.has(lastWord)) return true;
    return false;
  };

  const pushBoth = (ch: string) => {
    outStripped.push(ch);
    outCodeOnly.push(ch);
  };

  const pushCommentOrBlank = (ch: string) => {
    outStripped.push(' ');
    outCodeOnly.push(' ');
  };

  const pushStringChar = (ch: string) => {
    outStripped.push(ch);
    outCodeOnly.push(ch === '\n' || ch === '\r' ? ch : ' ');
  };

  while (i < len) {
    const ch = content[i];
    const next = i + 1 < len ? content[i + 1] : '';
    const top = modeStack[modeStack.length - 1];

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        atLineStart = true;
        pushBoth(ch);
      } else if (ch === '\r') {
        pushBoth(ch);
      } else {
        pushCommentOrBlank(ch);
      }
      i++;
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        pushCommentOrBlank(ch);
        pushCommentOrBlank(next);
        i += 2;
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\n') atLineStart = true;
        pushBoth(ch);
        i++;
      } else {
        pushCommentOrBlank(ch);
        i++;
      }
      continue;
    }

    if (inSingle) {
      pushStringChar(ch);
      if (isSql) {
        if (ch === "'" && next === "'") {
          pushStringChar(next);
          i += 2;
          continue;
        }
        if (ch === "'") {
          inSingle = false;
          recordNonWordChar("'");
        }
      } else {
        if (ch === '\\' && i + 1 < len) {
          pushStringChar(next);
          if (next === '\n') atLineStart = true;
          i += 2;
          continue;
        }
        if (ch === "'" || ch === '\n') {
          inSingle = false;
          if (ch === '\n') {
            flushWord();
            atLineStart = true;
          } else {
            recordNonWordChar("'");
          }
        }
      }
      if (ch === '\n') atLineStart = true;
      i++;
      continue;
    }

    if (inDouble) {
      pushStringChar(ch);
      if (isSql) {
        if (ch === '"') {
          inDouble = false;
          recordNonWordChar('"');
        }
      } else {
        if (ch === '\\' && i + 1 < len) {
          pushStringChar(next);
          if (next === '\n') atLineStart = true;
          i += 2;
          continue;
        }
        if (ch === '"' || ch === '\n') {
          inDouble = false;
          if (ch === '\n') {
            flushWord();
            atLineStart = true;
          } else {
            recordNonWordChar('"');
          }
        }
      }
      if (ch === '\n') atLineStart = true;
      i++;
      continue;
    }

    if (inRegex) {
      pushStringChar(ch);
      if (ch === '\\' && i + 1 < len && next !== '\n' && next !== '\r') {
        pushStringChar(next);
        i += 2;
        continue;
      }
      if (ch === '\n' || ch === '\r') {
        inRegex = false;
        inRegexClass = false;
        if (ch === '\n') {
          flushWord();
          atLineStart = true;
        }
        i++;
        continue;
      }
      if (inRegexClass) {
        if (ch === ']') {
          inRegexClass = false;
        }
        i++;
        continue;
      }
      if (ch === '[') {
        inRegexClass = true;
        i++;
        continue;
      }
      if (ch === '/') {
        inRegex = false;
        recordNonWordChar('/');
      }
      i++;
      continue;
    }

    if (top.kind === 'template') {
      if (ch === '\\' && i + 1 < len) {
        pushStringChar(ch);
        pushStringChar(next);
        if (next === '\n') atLineStart = true;
        i += 2;
        continue;
      }
      if (ch === '$' && next === '{') {
        pushStringChar(ch);
        pushStringChar(next);
        modeStack.push({ kind: 'js', braceDepth: 0 });
        lastSigChar = '{';
        lastWord = '';
        currentWord = '';
        wasArrow = false;
        atLineStart = false;
        i += 2;
        continue;
      }
      if (ch === '`') {
        pushStringChar(ch);
        modeStack.pop();
        recordNonWordChar('`');
        i++;
        continue;
      }
      pushStringChar(ch);
      i++;
      continue;
    }

    if (top.kind === 'jsx_text') {
      if (ch === '{') {
        pushBoth(ch);
        modeStack.push({ kind: 'js', braceDepth: 0 });
        lastSigChar = '{';
        lastWord = '';
        currentWord = '';
        wasArrow = false;
        atLineStart = false;
        i++;
        continue;
      }
      if (ch === '<' && next === '/') {
        modeStack[modeStack.length - 1] = { kind: 'jsx_closing' };
        pushBoth('<');
        pushBoth('/');
        i += 2;
        continue;
      }
      if (ch === '<') {
        const probe = looksLikeJsxOpenTag(content, i);
        if (probe.isFragment) {
          pushBoth('<');
          pushBoth('>');
          modeStack.push({ kind: 'jsx_text' });
          i += 2;
          continue;
        }
        if (probe.isJsx) {
          pushBoth('<');
          modeStack.push({ kind: 'jsx_tag', angleDepth: 0 });
          i++;
          continue;
        }
      }
      pushStringChar(ch);
      i++;
      continue;
    }

    if (top.kind === 'jsx_closing') {
      pushBoth(ch);
      if (ch === '>') {
        modeStack.pop();
        const newTop = modeStack[modeStack.length - 1];
        if (newTop.kind === 'js') {
          recordNonWordChar('>');
          wasArrow = false;
        }
      }
      i++;
      continue;
    }

    if (top.kind === 'jsx_tag') {
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        pushCommentOrBlank(ch);
        pushCommentOrBlank(next);
        i += 2;
        continue;
      }
      if (ch === '/' && next === '/') {
        const prefix = content.slice(Math.max(0, i - 10), i);
        const isUrlScheme = /\b(?:https?|wss?|ftp):$/i.test(prefix);
        if (!isUrlScheme) {
          inLineComment = true;
          pushCommentOrBlank(ch);
          pushCommentOrBlank(next);
          i += 2;
          continue;
        }
      }
      if (ch === "'") {
        inSingle = true;
        pushStringChar(ch);
        i++;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        pushStringChar(ch);
        i++;
        continue;
      }
      if (ch === '{') {
        pushBoth(ch);
        modeStack.push({ kind: 'js', braceDepth: 0 });
        lastSigChar = '{';
        lastWord = '';
        currentWord = '';
        wasArrow = false;
        atLineStart = false;
        i++;
        continue;
      }
      if (ch === '<') {
        top.angleDepth++;
        pushBoth(ch);
        i++;
        continue;
      }
      if (ch === '/' && next === '>' && top.angleDepth === 0) {
        pushBoth('/');
        pushBoth('>');
        modeStack.pop();
        const newTop = modeStack[modeStack.length - 1];
        if (newTop.kind === 'js') {
          recordNonWordChar('>');
          wasArrow = false;
        }
        i += 2;
        continue;
      }
      if (ch === '>') {
        if (top.angleDepth > 0) {
          top.angleDepth--;
          pushBoth(ch);
          i++;
          continue;
        }
        pushBoth(ch);
        modeStack[modeStack.length - 1] = { kind: 'jsx_text' };
        i++;
        continue;
      }
      pushBoth(ch);
      i++;
      continue;
    }

    // top.kind === 'js' (or SQL)
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      pushCommentOrBlank(ch);
      pushCommentOrBlank(next);
      i += 2;
      continue;
    }

    if (!isSql && ch === '/' && next === '/') {
      const prefix = content.slice(Math.max(0, i - 10), i);
      const isUrlScheme = /\b(?:https?|wss?|ftp):$/i.test(prefix);
      if (!isUrlScheme) {
        inLineComment = true;
        pushCommentOrBlank(ch);
        pushCommentOrBlank(next);
        i += 2;
        continue;
      }
    }

    if (isSql && ch === '-' && next === '-') {
      inLineComment = true;
      pushCommentOrBlank(ch);
      pushCommentOrBlank(next);
      i += 2;
      continue;
    }

    if (!isSql && ch === '/' && isExprStart() && hasClosingRegexSlashOnLine(content, i)) {
      inRegex = true;
      inRegexClass = false;
      atLineStart = false;
      pushStringChar(ch);
      i++;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      atLineStart = false;
      pushStringChar(ch);
      i++;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      atLineStart = false;
      pushStringChar(ch);
      i++;
      continue;
    }

    if (!isSql && ch === '`') {
      modeStack.push({ kind: 'template' });
      atLineStart = false;
      pushStringChar(ch);
      i++;
      continue;
    }

    if (isJsx && ch === '<' && isExprStart()) {
      const probe = looksLikeJsxOpenTag(content, i);
      if (probe.isFragment) {
        pushBoth('<');
        pushBoth('>');
        modeStack.push({ kind: 'jsx_text' });
        i += 2;
        continue;
      }
      if (probe.isJsx) {
        pushBoth('<');
        modeStack.push({ kind: 'jsx_tag', angleDepth: 0 });
        i++;
        continue;
      }
    }

    if (!isSql && ch === '{') {
      top.braceDepth++;
      pushBoth(ch);
      recordNonWordChar(ch);
      i++;
      continue;
    }

    if (!isSql && ch === '}') {
      if (top.braceDepth > 0) {
        top.braceDepth--;
        pushBoth(ch);
        recordNonWordChar(ch);
        i++;
        continue;
      }
      if (modeStack.length > 1) {
        modeStack.pop();
        const newTop = modeStack[modeStack.length - 1];
        if (newTop.kind === 'template') {
          pushStringChar(ch);
        } else {
          pushBoth(ch);
        }
        i++;
        continue;
      }
      pushBoth(ch);
      recordNonWordChar(ch);
      i++;
      continue;
    }

    if (ch === '\n') {
      flushWord();
      atLineStart = true;
    } else if (ch === ' ' || ch === '\t' || ch === '\r') {
      flushWord();
    } else if (/[A-Za-z0-9_$]/.test(ch)) {
      currentWord += ch;
      lastSigChar = ch;
      wasArrow = false;
      atLineStart = false;
    } else {
      recordNonWordChar(ch);
    }

    pushBoth(ch);
    i++;
  }

  return {
    stripped: outStripped.join(''),
    codeOnly: outCodeOnly.join(''),
  };
}

function maskNegativeAssertionsPreservingLines(code: string): string {
  let masked = code;
  for (const pattern of NEGATIVE_ASSERTION_PATTERNS) {
    masked = masked.replace(pattern, (match) => blankPreservingNewlines(match));
  }
  return masked;
}

function getLineNumberAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text.charCodeAt(i) === 10) {
      line++;
    }
  }
  return line;
}

export function findRazorpayViolationsInContent(
  content: string,
  fileLabel = 'inline'
): RazorpayViolation[] {
  const isSql = fileLabel.toLowerCase().endsWith('.sql');
  const isJsx =
    !isSql &&
    (/\.(?:tsx|jsx)$/i.test(fileLabel) ||
      (fileLabel === 'inline' && /<\/[A-Za-z0-9_$.]*>/.test(content)));
  const { stripped, codeOnly } = scanSourcePreservingLines(content, isSql, isJsx);
  const sanitized = maskNegativeAssertionsPreservingLines(stripped);

  const rawLines = content.split(/\r?\n/);
  const sanitizedLines = sanitized.split(/\r?\n/);

  const violations: RazorpayViolation[] = [];
  const flaggedLines = new Set<number>();

  const recordViolation = (lineNum: number, reason: string, fallbackText?: string) => {
    if (flaggedLines.has(lineNum)) return;
    flaggedLines.add(lineNum);
    const lineText = (rawLines[lineNum - 1] ?? fallbackText ?? '').trim();
    violations.push({
      file: fileLabel,
      line: lineNum,
      text: lineText,
      reason,
    });
  };

  const fullTextImportPatterns: Array<{ regex: RegExp; reason: string }> = [
    {
      regex: RAZORPAY_DYNAMIC_IMPORT_REGEX,
      reason: 'Razorpay dynamic import() detected',
    },
    {
      regex: RAZORPAY_MULTILINE_IMPORT_REGEX,
      reason: 'Razorpay module import/export detected',
    },
    {
      regex: RAZORPAY_REQUIRE_REGEX,
      reason: 'Razorpay require() call detected',
    },
    {
      regex: RAZORPAY_URL_REGEX,
      reason: 'External Razorpay URL, CDN, or endpoint reference detected',
    },
  ];

  for (const { regex, reason } of fullTextImportPatterns) {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(sanitized)) !== null) {
      const startLine = getLineNumberAt(sanitized, match.index);
      const endLine = getLineNumberAt(sanitized, match.index + match[0].length - 1);
      recordViolation(startLine, reason, match[0]);
      for (let ln = startLine + 1; ln <= endLine; ln++) {
        flaggedLines.add(ln);
      }
    }
  }

  RAZORPAY_SHORTHAND_PROP_REGEX.lastIndex = 0;
  let shorthandMatch: RegExpExecArray | null;
  while ((shorthandMatch = RAZORPAY_SHORTHAND_PROP_REGEX.exec(codeOnly)) !== null) {
    const idOffset = shorthandMatch[0].toLowerCase().indexOf('razorpay');
    const lineNum = getLineNumberAt(
      codeOnly,
      shorthandMatch.index + (idOffset >= 0 ? idOffset : 0)
    );
    recordViolation(
      lineNum,
      'Unnegated Razorpay payment method or config key detected',
      shorthandMatch[0]
    );
  }

  for (let idx = 0; idx < sanitizedLines.length; idx++) {
    const lineNum = idx + 1;
    if (flaggedLines.has(lineNum)) continue;

    const lineCode = sanitizedLines[idx];

    if (RAZORPAY_KEY_REGEX.test(lineCode) || RAZORPAY_CAMELCASE_ID_REGEX.test(lineCode)) {
      recordViolation(lineNum, 'Razorpay environment, webhook, or API key identifier detected');
      continue;
    }

    if (RAZORPAY_SDK_REGEX.test(lineCode)) {
      recordViolation(lineNum, 'Razorpay SDK instantiation or global symbol detected');
      continue;
    }

    if (RAZORPAY_CONFIG_OR_METHOD_REGEX.test(lineCode)) {
      recordViolation(lineNum, 'Unnegated Razorpay payment method or config key detected');
    }
  }

  return violations.sort((a, b) => a.line - b.line);
}

export function findRazorpayIntegrationViolations(files?: string[]): RazorpayViolation[] {
  const targetFiles =
    files ??
    [
      ...(repoFileExists('index.html') ? ['index.html'] : []),
      ...listRepoFiles('src', { extensions: ['.ts', '.tsx', '.js', '.jsx'] }).filter(
        (rel) => !rel.startsWith('src/test/')
      ),
      ...listRepoFiles('supabase', { extensions: ['.sql', '.ts', '.js'] }),
    ];

  const violations: RazorpayViolation[] = [];

  for (const relPath of targetFiles) {
    if (!repoFileExists(relPath)) continue;
    const content = readRepoFile(relPath);
    violations.push(...findRazorpayViolationsInContent(content, relPath));
  }

  return violations;
}
