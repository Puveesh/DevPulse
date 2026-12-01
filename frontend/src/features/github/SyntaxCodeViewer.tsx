import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, FileCode2, FileText } from 'lucide-react';
import { toSafeExternalHref } from '../../lib/url';

interface Token {
  text: string;
  type: 'plain' | 'keyword' | 'string' | 'comment' | 'number' | 'type' | 'punctuation';
}

const LANGUAGE_MAP: Record<string, string> = {
  ts: 'TypeScript',
  tsx: 'TypeScript JSX',
  js: 'JavaScript',
  jsx: 'JavaScript JSX',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  java: 'Java',
  py: 'Python',
  go: 'Go',
  rs: 'Rust',
  rb: 'Ruby',
  php: 'PHP',
  cs: 'C#',
  cpp: 'C++',
  c: 'C',
  h: 'C/C++ Header',
  sql: 'SQL',
  json: 'JSON',
  yml: 'YAML',
  yaml: 'YAML',
  xml: 'XML',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  md: 'Markdown',
  sh: 'Shell',
  bash: 'Bash',
  ps1: 'PowerShell',
  dockerfile: 'Dockerfile',
  toml: 'TOML',
  properties: 'Properties',
  gradle: 'Gradle',
};

const KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'function', 'const', 'let', 'var', 'return',
  'if', 'else', 'for', 'while', 'switch', 'case', 'break', 'continue', 'try', 'catch',
  'finally', 'throw', 'new', 'class', 'interface', 'type', 'extends', 'implements',
  'public', 'private', 'protected', 'static', 'final', 'void', 'async', 'await',
  'package', 'record', 'enum', 'struct', 'fn', 'pub', 'use', 'mod', 'def', 'elif',
  'pass', 'with', 'as', 'in', 'not', 'and', 'or', 'true', 'false', 'null', 'nil',
  'None', 'True', 'False', 'undefined', 'SELECT', 'FROM', 'WHERE', 'CREATE', 'TABLE',
  'ALTER', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'DELETE', 'JOIN', 'ON', 'INDEX',
  'PRIMARY', 'KEY', 'NOT', 'NULL', 'CONSTRAINT', 'FOREIGN', 'REFERENCES',
]);

export function detectLanguage(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower === 'dockerfile') return 'Dockerfile';
  if (lower === 'makefile') return 'Makefile';
  const ext = lower.includes('.') ? lower.split('.').pop() || '' : '';
  return LANGUAGE_MAP[ext] || 'Plain Text';
}

function tokenizeLine(line: string, lang: string): Token[] {
  if (!line) return [{ text: '', type: 'plain' }];

  // Whole-line comments
  const trimmed = line.trimStart();
  if (
    trimmed.startsWith('//') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('--') ||
    trimmed.startsWith('/*') ||
    trimmed.startsWith('*')
  ) {
    return [{ text: line, type: 'comment' }];
  }

  // JSON key-value highlighting
  if (lang === 'JSON') {
    const tokens: Token[] = [];
    const regex = /("(?:\\.|[^"\\])*")|(\b\d+(?:\.\d+)?\b)|(\btrue\b|\bfalse\b|\bnull\b)|([{}[\]:,])/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: line.slice(lastIndex, match.index), type: 'plain' });
      }
      if (match[1]) {
        const after = line.slice(regex.lastIndex).trimStart();
        tokens.push({ text: match[1], type: after.startsWith(':') ? 'type' : 'string' });
      } else if (match[2]) {
        tokens.push({ text: match[2], type: 'number' });
      } else if (match[3]) {
        tokens.push({ text: match[3], type: 'keyword' });
      } else if (match[4]) {
        tokens.push({ text: match[4], type: 'punctuation' });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) {
      tokens.push({ text: line.slice(lastIndex), type: 'plain' });
    }
    return tokens;
  }

  // Generic code tokenizer
  const tokens: Token[] = [];
  const tokenRegex =
    /(\/\/.*$|#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(\b[A-Z][A-Za-z0-9_]*\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, match.index), type: 'plain' });
    }
    if (match[1]) {
      tokens.push({ text: match[1], type: 'comment' });
    } else if (match[2]) {
      tokens.push({ text: match[2], type: 'string' });
    } else if (match[3]) {
      tokens.push({ text: match[3], type: 'number' });
    } else if (match[4]) {
      tokens.push({
        text: match[4],
        type: KEYWORDS.has(match[4]) ? 'keyword' : 'type',
      });
    } else if (match[5]) {
      tokens.push({
        text: match[5],
        type: KEYWORDS.has(match[5]) ? 'keyword' : 'plain',
      });
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), type: 'plain' });
  }
  return tokens;
}

function tokenClass(type: Token['type']): string {
  switch (type) {
    case 'keyword':
      return 'text-purple-400 font-medium';
    case 'string':
      return 'text-emerald-400';
    case 'comment':
      return 'text-zinc-500 italic';
    case 'number':
      return 'text-amber-300';
    case 'type':
      return 'text-sky-300';
    case 'punctuation':
      return 'text-zinc-400';
    default:
      return 'text-zinc-200';
  }
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface SyntaxCodeViewerProps {
  filename: string;
  content: string;
  size: number;
  binary?: boolean;
  truncated?: boolean;
  htmlUrl?: string | null;
}

export const SyntaxCodeViewer: React.FC<SyntaxCodeViewerProps> = ({
  filename,
  content,
  size,
  binary = false,
  truncated = false,
  htmlUrl,
}) => {
  const [copied, setCopied] = useState(false);
  const language = useMemo(() => detectLanguage(filename), [filename]);
  const lines = useMemo(() => content.split(/\r?\n/), [content]);
  const safeHref = toSafeExternalHref(htmlUrl);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 overflow-hidden">
      {/* File header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-zinc-900/90 border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileCode2 className="w-4 h-4 text-blue-400 shrink-0" />
          <span className="font-mono font-medium text-zinc-100 truncate">{filename}</span>
          <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700 text-[11px]">
            {language}
          </span>
          <span className="text-zinc-500 font-mono text-[11px]">
            {!binary && !truncated ? `${lines.length} lines · ` : ''}
            {formatFileSize(size)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!binary && !truncated && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
          {safeHref && (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 transition-colors"
            >
              <span>Open on GitHub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* File body */}
      {binary || truncated ? (
        <div className="p-8 text-center space-y-3 text-xs text-zinc-400">
          <p>
            {binary
              ? 'This is a binary file and cannot be rendered as text.'
              : `This file (${formatFileSize(size)}) exceeds the inline preview limit.`}
          </p>
          {safeHref && (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 transition-colors"
            >
              <span>View raw file on GitHub</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[580px] overflow-y-auto">
          <table className="w-full border-collapse font-mono text-xs leading-5">
            <tbody>
              {lines.map((line, idx) => {
                const tokens = tokenizeLine(line, language);
                return (
                  <tr key={idx} className="hover:bg-zinc-900/70">
                    <td className="select-none text-right pr-4 pl-3 py-0.5 text-zinc-600 w-12 align-top border-r border-zinc-900">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-0.5 whitespace-pre text-zinc-200">
                      {tokens.map((tok, tIdx) => (
                        <span key={tIdx} className={tokenClass(tok.type)}>
                          {tok.text}
                        </span>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

interface ReadmePreviewProps {
  name: string;
  content: string;
  htmlUrl?: string | null;
}

export const ReadmePreview: React.FC<ReadmePreviewProps> = ({ name, content, htmlUrl }) => {
  const safeHref = toSafeExternalHref(htmlUrl);
  const lines = useMemo(() => content.split(/\r?\n/), [content]);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-900/80 border-b border-zinc-800 text-xs">
        <div className="flex items-center gap-2 font-medium text-zinc-200">
          <FileText className="w-4 h-4 text-emerald-400" />
          <span className="font-mono">{name}</span>
        </div>
        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-zinc-400 hover:text-zinc-200"
          >
            <span>Open on GitHub</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
      <div className="p-5 space-y-2.5 text-sm text-zinc-300 leading-relaxed overflow-x-auto">
        {renderSimpleMarkdown(lines)}
      </div>
    </div>
  );
};

function renderSimpleMarkdown(lines: string[]): React.ReactNode[] {
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith('```')) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLines = [];
      } else {
        inCodeBlock = false;
        elements.push(
          <pre
            key={`code-${i}`}
            className="rounded-lg bg-zinc-950 border border-zinc-800 p-3 font-mono text-xs text-blue-300 overflow-x-auto my-2"
          >
            <code>{codeLines.join('\n')}</code>
          </pre>
        );
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h3 key={i} className="text-base font-semibold text-zinc-100 pt-2">
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={i} className="text-lg font-semibold text-zinc-100 border-b border-zinc-800 pb-1 pt-3">
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h1 key={i} className="text-xl font-bold text-white border-b border-zinc-800 pb-1.5 pt-1">
          {line.slice(2)}
        </h1>
      );
    } else if (/^\s*[-*]\s+/.test(line)) {
      elements.push(
        <div key={i} className="flex items-start gap-2 pl-2 text-xs text-zinc-300">
          <span className="text-zinc-500 mt-0.5">•</span>
          <span>{line.replace(/^\s*[-*]\s+/, '')}</span>
        </div>
      );
    } else if (line.trim() === '') {
      elements.push(<div key={i} className="h-1" />);
    } else {
      elements.push(
        <p key={i} className="text-xs text-zinc-300">
          {line}
        </p>
      );
    }
  }

  return elements;
}
