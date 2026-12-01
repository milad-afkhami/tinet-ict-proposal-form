import { CKEditor } from '@ckeditor/ckeditor5-react';
import ClassicEditor from '@ckeditor/ckeditor5-build-classic';
import { sanitizeProposalHtml } from '../lib/richContent';

type RichFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function RichField({ label, value, onChange }: RichFieldProps) {
  const html = sanitizeProposalHtml(value || '');

  return (
    <div className="rich-field ckeditor-field">
      <div className="ckeditor-label">ویرایشگر غنی برای {label}</div>
      <CKEditor
        editor={ClassicEditor as any}
        data={html}
        config={{
          language: 'fa',
          placeholder: 'متن این بخش را وارد کنید…',
          toolbar: [
            'heading', '|', 'bold', 'italic', 'link', '|',
            'bulletedList', 'numberedList', 'blockQuote', '|',
            'insertTable', 'undo', 'redo',
          ],
          table: {
            contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
          },
        }}
        onChange={(_, editor) => onChange(editor.getData())}
      />
      <div className="rich-editor-preview" aria-label={`پیش‌نمایش ${label}`}>
        <div className="preview-label">پیش‌نمایش قالب‌شده</div>
        <div dangerouslySetInnerHTML={{ __html: sanitizeProposalHtml(value || 'متن شما پس از ورود اینجا نمایش داده می‌شود.') }} />
      </div>
    </div>
  );
}
