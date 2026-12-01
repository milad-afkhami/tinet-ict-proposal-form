import { useEffect, useMemo, useRef, useState } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  Autoformat,
  BlockQuote,
  Bold,
  ClassicEditor,
  Essentials,
  Heading,
  Indent,
  IndentBlock,
  Italic,
  Link,
  List,
  Paragraph,
  PasteFromOffice,
  RemoveFormat,
  Table,
  TableToolbar,
  Underline,
  type EditorConfig,
} from 'ckeditor5';
import faTranslations from 'ckeditor5/translations/fa.js';
import 'ckeditor5/ckeditor5.css';
import { FiCode, FiEdit3, FiEye } from 'react-icons/fi';
import { sanitizeProposalHtml } from '../lib/richContent';

type RichFieldProps = {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

type EditorMode = 'visual' | 'source' | 'preview';

export function RichField({ id, label, value, onChange, placeholder }: RichFieldProps) {
  const [mode, setMode] = useState<EditorMode>('visual');
  const editorRef = useRef<ClassicEditor | null>(null);
  const lastEmittedRef = useRef<string | null>(null);
  const initialVisualDataRef = useRef<string>(sanitizeProposalHtml(value || ''));

  const resolvedPlaceholder = placeholder || `متن ${label.replace(/\s*\*\s*$/, '')} را وارد کنید…`;

  const editorConfig = useMemo<EditorConfig>(
    () => ({
      licenseKey: 'GPL',
      language: { ui: 'fa', content: 'fa' },
      translations: [faTranslations],
      placeholder: resolvedPlaceholder,
      plugins: [
        Essentials,
        Paragraph,
        Heading,
        Bold,
        Italic,
        Underline,
        Link,
        List,
        BlockQuote,
        Table,
        TableToolbar,
        Indent,
        IndentBlock,
        Autoformat,
        PasteFromOffice,
        RemoveFormat,
      ],
      toolbar: {
        items: [
          'heading',
          '|',
          'bold',
          'italic',
          'underline',
          'link',
          'removeFormat',
          '|',
          'bulletedList',
          'numberedList',
          'outdent',
          'indent',
          'blockQuote',
          '|',
          'insertTable',
          '|',
          'undo',
          'redo',
        ],
        shouldNotGroupWhenFull: false,
      },
      heading: {
        options: [
          { model: 'paragraph', title: 'پاراگراف', class: 'ck-heading_paragraph' },
          { model: 'heading2', view: 'h2', title: 'تیتر بخش', class: 'ck-heading_heading2' },
          { model: 'heading3', view: 'h3', title: 'زیرتیتر', class: 'ck-heading_heading3' },
          { model: 'heading4', view: 'h4', title: 'تیتر فرعی', class: 'ck-heading_heading4' },
        ],
      },
      link: {
        defaultProtocol: 'https://',
      },
      table: {
        contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
      },
    }),
    [resolvedPlaceholder],
  );

  // Sync external draft updates (e.g. Koosha async load) without interrupting live typing.
  useEffect(() => {
    if (mode !== 'visual') return;
    if (value === lastEmittedRef.current) return;
    const nextHtml = sanitizeProposalHtml(value || '');
    initialVisualDataRef.current = nextHtml;
    if (editorRef.current && editorRef.current.getData() !== nextHtml) {
      editorRef.current.setData(nextHtml);
    }
    lastEmittedRef.current = value;
  }, [value, mode]);

  const switchMode = (nextMode: EditorMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'visual') {
      const normalized = sanitizeProposalHtml(value || '');
      initialVisualDataRef.current = normalized;
      lastEmittedRef.current = normalized;
      if (normalized !== value) {
        onChange(normalized);
      }
    }
    setMode(nextMode);
  };

  const sanitizedPreview = useMemo(
    () => sanitizeProposalHtml(value || ''),
    [value],
  );

  return (
    <div id={id} className="rich-field ckeditor-field" data-mode={mode}>
      <div className="rich-mode-bar" role="tablist" aria-label={`حالت ویرایش ${label}`}>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'visual'}
          onClick={() => switchMode('visual')}
          className={`rich-mode-btn ${mode === 'visual' ? 'is-active' : ''}`}
        >
          <FiEdit3 className="inline" /> ویرایشگر دیداری
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'source'}
          onClick={() => switchMode('source')}
          className={`rich-mode-btn ${mode === 'source' ? 'is-active' : ''}`}
        >
          <FiCode className="inline" /> کد HTML / Markdown
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'preview'}
          onClick={() => switchMode('preview')}
          className={`rich-mode-btn ${mode === 'preview' ? 'is-active' : ''}`}
        >
          <FiEye className="inline" /> پیش‌نمایش سند
        </button>
      </div>

      {mode === 'visual' && (
        <div className="ckeditor-surface">
          <CKEditor
            editor={ClassicEditor}
            data={initialVisualDataRef.current}
            config={editorConfig}
            onReady={(editor) => {
              editorRef.current = editor;
              const currentHtml = sanitizeProposalHtml(value || '');
              if (currentHtml && editor.getData() !== currentHtml) {
                editor.setData(currentHtml);
              }
            }}
            onChange={(_, editor) => {
              const data = editor.getData();
              lastEmittedRef.current = data;
              onChange(data);
            }}
          />
        </div>
      )}

      {mode === 'source' && (
        <textarea
          aria-label={`کد منبع ${label}`}
          dir="auto"
          rows={10}
          value={value}
          onChange={(e) => {
            lastEmittedRef.current = null;
            onChange(e.target.value);
          }}
          placeholder="می‌توانید متن Markdown یا HTML مجاز را اینجا وارد یا ویرایش کنید…"
          className="rich-source-textarea"
        />
      )}

      {mode === 'preview' && (
        <div className="rich-editor-preview" aria-label={`پیش‌نمایش ${label}`}>
          {sanitizedPreview ? (
            <div className="rich-content" dangerouslySetInnerHTML={{ __html: sanitizedPreview }} />
          ) : (
            <p className="text-sm text-[#777a77]">متن شما پس از ورود اینجا نمایش داده می‌شود.</p>
          )}
        </div>
      )}
    </div>
  );
}
