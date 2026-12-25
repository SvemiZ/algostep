import React, { useMemo, useState } from 'react';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';
import { Check, Code2, Copy, Eye, Pencil } from 'lucide-react';

hljs.registerLanguage('cpp', cpp);

interface CppCodeViewerProps {
  code: string;
  onChange: (value: string) => void;
}

const DEFAULT_CPP_SKELETON = `class Solution {
public:
    // 在此粘贴或编写你的 C++ AC 代码
    
};`;

export const CppCodeViewer: React.FC<CppCodeViewerProps> = ({ code, onChange }) => {
  const [mode, setMode] = useState<'edit' | 'preview'>(code.trim() ? 'preview' : 'edit');
  const [copied, setCopied] = useState(false);

  const highlightedHtml = useMemo(() => {
    if (!code.trim()) return '';
    try {
      return hljs.highlight(code, { language: 'cpp' }).value;
    } catch {
      return code;
    }
  }, [code]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}    ${code.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  };

  const handleCopy = async () => {
    if (!code.trim()) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-900">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-800/90 border-b border-slate-700/80">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Code2 className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-medium">C++ 代码沉淀</span>
        </div>
        <div className="flex items-center gap-1.5">
          {!code.trim() && (
            <button
              type="button"
              onClick={() => {
                onChange(DEFAULT_CPP_SKELETON);
                setMode('edit');
              }}
              className="px-2 py-1 text-xs rounded-md text-slate-300 hover:text-white hover:bg-slate-700 transition"
            >
              插入骨架
            </button>
          )}
          <button
            type="button"
            onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md text-slate-200 hover:bg-slate-700 transition"
          >
            {mode === 'edit' ? (
              <>
                <Eye className="w-3.5 h-3.5" /> 高亮预览
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" /> 编辑代码
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!code.trim()}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md text-slate-200 hover:bg-slate-700 disabled:opacity-40 transition"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" /> 已复制
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" /> 复制
              </>
            )}
          </button>
        </div>
      </div>

      {mode === 'edit' ? (
        <textarea
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          rows={11}
          placeholder="// 粘贴你的 C++ AC 代码（支持 Tab 四空格缩进）..."
          className="w-full p-3.5 bg-slate-900 text-slate-100 code-font text-[13px] leading-relaxed focus:outline-none resize-y placeholder:text-slate-500"
        />
      ) : code.trim() ? (
        <pre className="p-3.5 overflow-x-auto max-h-80 text-[13px] leading-relaxed code-font m-0">
          <code
            className="hljs language-cpp"
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        </pre>
      ) : (
        <div
          onClick={() => setMode('edit')}
          className="p-6 text-center text-xs text-slate-400 cursor-pointer hover:text-slate-300"
        >
          还没有保存 C++ 代码，点击此处粘贴你的 AC 代码
        </div>
      )}
    </div>
  );
};
