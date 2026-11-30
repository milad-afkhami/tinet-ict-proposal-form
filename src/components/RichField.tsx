import { useState } from 'react';
import { FiCode, FiEdit3, FiItalic, FiList, FiBold } from 'react-icons/fi';
import { sanitizeProposalHtml, sanitizeRichHtml } from '../lib/richContent';

type RichFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function RichField({ label, value, onChange, placeholder }: RichFieldProps) {
  const [sourceMode, setSourceMode] = useState(false);
  const preview = sanitizeProposalHtml(value || '');

  const format = (command: 'bold' | 'italic' | 'insertUnorderedList') => {
    document.execCommand(command);
  };

  return (
    <div className="rich-field">
      <div className="rich-toolbar" aria-label={`ابزارهای قالب‌بندی ${label}`}>
        <button type="button" className="btn btn-ghost btn-sm" onMouseDown={event => { event.preventDefault(); format('bold'); }} aria-label="پررنگ"><FiBold /></button>
        <button type="button" className="btn btn-ghost btn-sm" onMouseDown={event => { event.preventDefault(); format('italic'); }} aria-label="کج"><FiItalic /></button>
        <button type="button" className="btn btn-ghost btn-sm" onMouseDown={event => { event.preventDefault(); format('insertUnorderedList'); }} aria-label="فهرست"><FiList /></button>
        <button type="button" className={`btn btn-sm mr-auto ${sourceMode ? 'btn-secondary' : 'btn-ghost'}`} onClick={() => setSourceMode(current => !current)}>
          {sourceMode ? <FiEdit3 /> : <FiCode />} {sourceMode ? 'ویرایش دیداری' : 'ویرایش HTML / Markdown'}
        </button>
      </div>
      {sourceMode ? (
        <textarea
          aria-label={`کد HTML یا Markdown ${label}`}
          rows={10}
          value={value}
          onChange={event => onChange(event.target.value)}
          placeholder={placeholder}
          className="textarea textarea-bordered field rich-source"
        />
      ) : (
        <div
          role="textbox"
          aria-label={label}
          aria-multiline="true"
          contentEditable
          suppressContentEditableWarning
          className="rich-input"
          data-placeholder={placeholder}
          dangerouslySetInnerHTML={{ __html: preview }}
          onInput={event => onChange(sanitizeRichHtml(event.currentTarget.innerHTML))}
        />
      )}
      <div className="rich-editor-preview" aria-label={`پیش‌نمایش ${label}`}>
        <div className="preview-label">پیش‌نمایش قالب‌شده</div>
        <div dangerouslySetInnerHTML={{ __html: preview || '<p>متن شما پس از ورود اینجا نمایش داده می‌شود.</p>' }} />
      </div>
    </div>
  );
}
