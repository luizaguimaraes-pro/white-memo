'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import {
  LuBold,
  LuItalic,
  LuUnderline,
  LuStrikethrough,
  LuHeading2,
  LuHeading3,
  LuPilcrow,
  LuAlignLeft,
  LuAlignCenter,
  LuAlignRight,
  LuAlignJustify,
  LuList,
  LuListOrdered,
  LuQuote,
  LuUndo,
  LuRedo,
  LuRemoveFormatting,
} from 'react-icons/lu';
import { useEffect } from 'react';

export interface RichTextEditorProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly minHeight?: string;
  readonly className?: string;
}

/**
 * Converte texto puro com quebras de linha em estrutura de parágrafos HTML (<p>),
 * ou preserva conteúdo já formatado em HTML.
 */
export function normalizeContentToHtml(content: string): string {
  if (!content || !content.trim()) return '';
  // Se já contém tags HTML reconhecidas, preserva intacto
  if (/<[a-z][\s\S]*>/i.test(content)) {
    return content;
  }
  // Se é texto puro com quebras duplas (\n\n) ou simples, converte em <p>...</p>
  const paragraphs = content
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return '';

  return paragraphs
    .map((p) => `<p>${p.replace(/\r?\n/g, '<br />')}</p>`)
    .join('');
}

export function RichTextEditor({
  value,
  onChange,
  minHeight = 'min-h-[160px]',
  className = '',
}: RichTextEditorProps): React.JSX.Element {
  const normalizedInitial = normalizeContentToHtml(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: normalizedInitial,
    editorProps: {
      attributes: {
        class: `prose prose-sm sm:prose-base focus:outline-none p-4 text-ink w-full max-w-none leading-relaxed ${minHeight} [&_p]:mb-4 [&_p:last-child]:mb-0 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-3 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4 [&_blockquote]:border-l-4 [&_blockquote]:border-action/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4`,
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML());
    },
  });

  // Atualiza o conteúdo se o valor externo mudar
  useEffect(() => {
    if (editor) {
      const normalized = normalizeContentToHtml(value);
      if (normalized !== editor.getHTML()) {
        editor.commands.setContent(normalized);
      }
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div
        className={`rounded-lg border border-line-subtle bg-surface animate-pulse ${minHeight}`}
      />
    );
  }

  const btnBase =
    'p-1.5 rounded-md text-ink-muted hover:bg-surface-2-hover hover:text-ink transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer';
  const btnActive = 'bg-surface text-action font-semibold shadow-xs';

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-lg border border-line-subtle bg-surface focus-within:border-action focus-within:ring-1 focus-within:ring-action/30 transition-all shadow-2xs ${className}`}
    >
      {/* Barra de Ferramentas de Formatação */}
      <div className="flex flex-wrap items-center gap-1 border-b border-line-subtle bg-surface-2/60 p-1.5 backdrop-blur-xs select-none">
        {/* Desfazer / Refazer */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().chain().focus().undo().run()}
            className={btnBase}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
          >
            <LuUndo className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().chain().focus().redo().run()}
            className={btnBase}
            title="Refazer (Ctrl+Y)"
            aria-label="Refazer"
          >
            <LuRedo className="size-4" />
          </button>
        </div>

        <div className="w-px h-4 bg-line-subtle mx-1" aria-hidden="true" />

        {/* Tipos de Bloco / Títulos / Parágrafo */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().setParagraph().run()}
            className={`${btnBase} ${editor.isActive('paragraph') ? btnActive : ''}`}
            title="Parágrafo normal"
            aria-label="Parágrafo normal"
          >
            <LuPilcrow className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`${btnBase} ${editor.isActive('heading', { level: 2 }) ? btnActive : ''}`}
            title="Título Secundário (H2)"
            aria-label="Título Secundário (H2)"
          >
            <LuHeading2 className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`${btnBase} ${editor.isActive('heading', { level: 3 }) ? btnActive : ''}`}
            title="Subtítulo (H3)"
            aria-label="Subtítulo (H3)"
          >
            <LuHeading3 className="size-4" />
          </button>
        </div>

        <div className="w-px h-4 bg-line-subtle mx-1" aria-hidden="true" />

        {/* Estilos Inline (Negrito, Itálico, Sublinhado, Riscado) */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            disabled={!editor.can().chain().focus().toggleBold().run()}
            className={`${btnBase} ${editor.isActive('bold') ? btnActive : ''}`}
            title="Negrito (Ctrl+B)"
            aria-label="Negrito"
          >
            <LuBold className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            disabled={!editor.can().chain().focus().toggleItalic().run()}
            className={`${btnBase} ${editor.isActive('italic') ? btnActive : ''}`}
            title="Itálico (Ctrl+I)"
            aria-label="Itálico"
          >
            <LuItalic className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            disabled={!editor.can().chain().focus().toggleUnderline().run()}
            className={`${btnBase} ${editor.isActive('underline') ? btnActive : ''}`}
            title="Sublinhado (Ctrl+U)"
            aria-label="Sublinhado"
          >
            <LuUnderline className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            disabled={!editor.can().chain().focus().toggleStrike().run()}
            className={`${btnBase} ${editor.isActive('strike') ? btnActive : ''}`}
            title="Riscado"
            aria-label="Riscado"
          >
            <LuStrikethrough className="size-4" />
          </button>
        </div>

        <div className="w-px h-4 bg-line-subtle mx-1" aria-hidden="true" />

        {/* Tipos de Alinhamento e Centralização de Texto */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            className={`${btnBase} ${editor.isActive({ textAlign: 'left' }) ? btnActive : ''}`}
            title="Alinhar à esquerda"
            aria-label="Alinhar à esquerda"
          >
            <LuAlignLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            className={`${btnBase} ${editor.isActive({ textAlign: 'center' }) ? btnActive : ''}`}
            title="Centralizar texto"
            aria-label="Centralizar texto"
          >
            <LuAlignCenter className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            className={`${btnBase} ${editor.isActive({ textAlign: 'right' }) ? btnActive : ''}`}
            title="Alinhar à direita"
            aria-label="Alinhar à direita"
          >
            <LuAlignRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
            className={`${btnBase} ${editor.isActive({ textAlign: 'justify' }) ? btnActive : ''}`}
            title="Justificar texto"
            aria-label="Justificar texto"
          >
            <LuAlignJustify className="size-4" />
          </button>
        </div>

        <div className="w-px h-4 bg-line-subtle mx-1" aria-hidden="true" />

        {/* Listas e Citações */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`${btnBase} ${editor.isActive('bulletList') ? btnActive : ''}`}
            title="Lista com marcadores"
            aria-label="Lista com marcadores"
          >
            <LuList className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`${btnBase} ${editor.isActive('orderedList') ? btnActive : ''}`}
            title="Lista numerada"
            aria-label="Lista numerada"
          >
            <LuListOrdered className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`${btnBase} ${editor.isActive('blockquote') ? btnActive : ''}`}
            title="Citação"
            aria-label="Citação"
          >
            <LuQuote className="size-4" />
          </button>
        </div>

        <div className="w-px h-4 bg-line-subtle mx-1" aria-hidden="true" />

        {/* Limpar Formatação */}
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={btnBase}
          title="Limpar formatação"
          aria-label="Limpar formatação"
        >
          <LuRemoveFormatting className="size-4" />
        </button>
      </div>

      {/* Área de Edição */}
      <div
        className="bg-surface cursor-text selection:bg-action/20"
        onClick={() => editor.commands.focus()}
      >
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
