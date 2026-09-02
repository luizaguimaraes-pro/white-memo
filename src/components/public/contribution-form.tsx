'use client';

import { useState } from 'react';
import { submitContribution } from '@/app/admin/contribuicoes/actions';

export function ContributionForm({ itemId, userId }: { itemId: string; userId?: string }) {
  const [content, setContent] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (!userId && (!authorName.trim() || !authorEmail.trim())) {
      setError('Por favor, preencha seu nome e e-mail.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await submitContribution(itemId, userId, content, authorName, authorEmail);
      setIsSuccess(true);
      setContent('');
      setAuthorName('');
      setAuthorEmail('');
    } catch (err: any) {
      setError(err.message || 'Erro ao enviar a contribuição.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="rounded-xl border border-success/30 bg-success/10 p-6 text-center text-sm text-success">
        <p className="font-semibold">Contribuição enviada com sucesso!</p>
        <p className="mt-2 text-ink-2">Agradecemos por ajudar a enriquecer nosso acervo.</p>
        <button 
          onClick={() => setIsSuccess(false)}
          className="mt-4 rounded-lg bg-surface px-4 py-2 font-semibold text-action transition-colors hover:bg-action/10"
        >
          Enviar outra contribuição
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-6 shadow-sm">
      <h3 className="mb-2 text-lg font-bold text-ink">Contribuir com o Acervo</h3>
      <p className="mb-4 text-sm text-ink-2">Tem informações adicionais sobre este item (nomes, datas, locais)? Compartilhe conosco.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {!userId && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-ink-2">Seu Nome *</label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                required
                disabled={isSubmitting}
                className="w-full rounded-lg border border-line p-2 text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-ink-2">Seu E-mail *</label>
              <input
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                required
                disabled={isSubmitting}
                className="w-full rounded-lg border border-line p-2 text-sm text-ink focus:border-action focus:ring-1 focus:ring-action/20"
              />
            </div>
          </div>
        )}

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Descreva aqui os detalhes..."
          className="w-full min-h-[120px] rounded-lg border border-line p-3 text-sm text-ink placeholder:text-ink-muted focus:border-action focus:ring-1 focus:ring-action/20"
          disabled={isSubmitting}
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-ink-muted">{content.length}/600 caracteres</span>
          <button
            type="submit"
            disabled={isSubmitting || !content.trim() || (!userId && (!authorName.trim() || !authorEmail.trim()))}
            className="flex items-center gap-2 rounded-lg bg-action px-5 py-2.5 text-sm font-semibold text-on-action transition-colors hover:bg-action-hover disabled:opacity-50"
          >
            {isSubmitting ? 'Enviando...' : 'Enviar Contribuição'}
          </button>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
      </form>
    </div>
  );
}
