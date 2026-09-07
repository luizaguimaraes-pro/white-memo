'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  LuBold as Bold,
  LuItalic as Italic,
  LuStrikethrough as Strikethrough,
  LuList as List,
  LuListOrdered as ListOrdered,
} from 'react-icons/lu';
import { useEffect } from 'react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false, // Força uso de apenas texto básico, caso queira
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base focus:outline-none min-h-[150px] p-4 text-ink w-full max-w-none',
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Atualizar o conteúdo se o value mudar de fora (ex: trocar de bloco no editor)
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  if (!editor) {
    return <div className="min-h-[200px] rounded-lg border border-line-subtle bg-surface animate-pulse" />;
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border border-line-subtle bg-surface focus-within:border-brand-primary/50 focus-within:ring-1 focus-within:ring-brand-primary/50 transition-all">
      <div className="flex flex-wrap items-center gap-1 border-b border-line-subtle bg-surface-2 p-1">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={!editor.can().chain().focus().toggleBold().run()}
          className={`p-1.5 rounded text-ink-muted hover:bg-surface hover:text-ink transition-colors ${editor.isActive('bold') ? 'bg-surface text-brand-primary font-bold shadow-sm' : ''}`}
          title="Negrito"
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={!editor.can().chain().focus().toggleItalic().run()}
          className={`p-1.5 rounded text-ink-muted hover:bg-surface hover:text-ink transition-colors ${editor.isActive('italic') ? 'bg-surface text-brand-primary font-bold shadow-sm' : ''}`}
          title="Itálico"
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          disabled={!editor.can().chain().focus().toggleStrike().run()}
          className={`p-1.5 rounded text-ink-muted hover:bg-surface hover:text-ink transition-colors ${editor.isActive('strike') ? 'bg-surface text-brand-primary shadow-sm' : ''}`}
          title="Riscado"
        >
          <Strikethrough size={16} />
        </button>
        <div className="w-px h-5 bg-line-subtle mx-1" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-1.5 rounded text-ink-muted hover:bg-surface hover:text-ink transition-colors ${editor.isActive('bulletList') ? 'bg-surface text-brand-primary shadow-sm' : ''}`}
          title="Lista com marcadores"
        >
          <List size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={`p-1.5 rounded text-ink-muted hover:bg-surface hover:text-ink transition-colors ${editor.isActive('orderedList') ? 'bg-surface text-brand-primary shadow-sm' : ''}`}
          title="Lista numerada"
        >
          <ListOrdered size={16} />
        </button>
      </div>
      
      <div className="bg-surface cursor-text" onClick={() => editor.commands.focus()}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
