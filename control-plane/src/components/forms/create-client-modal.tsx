'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2';
import { Modal } from '@/components/ui/modal';
import { Field, TextArea } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  clientFormSchema,
  LICENSE_PLANS,
  LICENSE_PLAN_LABELS,
  type ClientFormValues,
} from '@/lib/schemas/license';
import { createClientAction } from '@/app/actions/control-actions';

export interface CreateClientModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function CreateClientModal({
  isOpen,
  onClose,
}: CreateClientModalProps): React.JSX.Element {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors },
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: {
      name: '',
      slug: '',
      document: '',
      contactName: '',
      contactEmail: '',
      contactPhone: '',
      plan: 'PRO',
      notes: '',
    },
  });

  // Geração automática de slug a partir do nome
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    const generatedSlug = name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    setValue('slug', generatedSlug, { shouldValidate: true });
  };

  const onSubmit = async (data: ClientFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await createClientAction(data);
      if (res.success) {
        toast.success(`Instituição "${data.name}" cadastrada com sucesso!`);
        reset();
        onClose();
      } else {
        toast.error(res.error || 'Erro ao cadastrar instituição.');
      }
    } catch {
      toast.error('Erro de comunicação com o servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const planOptions = LICENSE_PLANS.map((p) => ({
    value: p,
    label: LICENSE_PLAN_LABELS[p],
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cadastrar Nova Instituição"
      description="Registro de órgão público ou entidade contratante do White Memo."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="Nome da Instituição"
            placeholder="Ex: Arquivo Público Municipal"
            error={errors.name?.message}
            required
            {...register('name', { onChange: handleNameChange })}
          />

          <Field
            label="Slug Canônico"
            placeholder="Ex: arquivo-publico-municipal"
            error={errors.slug?.message}
            help="Identificador único utilizado nas rotas e licenças."
            required
            {...register('slug')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="CNPJ / Documento Institucional"
            placeholder="Ex: 00.000.000/0001-00"
            error={errors.document?.message}
            {...register('document')}
          />

          <Controller
            name="plan"
            control={control}
            render={({ field }) => (
              <SelectField
                label="Plano Contratado"
                options={planOptions}
                value={field.value}
                onValueChange={field.onChange}
                error={errors.plan?.message}
                required
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field
            label="Nome do Gestor / Contato"
            placeholder="Ex: Dra. Mariana Silva"
            error={errors.contactName?.message}
            {...register('contactName')}
          />

          <Field
            label="E-mail Institucional"
            type="email"
            placeholder="Ex: gestao@instituicao.gov.br"
            error={errors.contactEmail?.message}
            {...register('contactEmail')}
          />

          <Field
            label="Telefone / Ramal"
            placeholder="Ex: (61) 3321-0000"
            error={errors.contactPhone?.message}
            {...register('contactPhone')}
          />
        </div>

        <TextArea
          label="Observações Contratuais / Metadados"
          placeholder="Ex: Contrato nº 2026/04 - Vigência com suporte dedicado 24/7."
          error={errors.notes?.message}
          {...register('notes')}
        />

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            icon={<HiOutlineBuildingOffice2 className="size-4" />}
          >
            Cadastrar Instituição
          </Button>
        </div>
      </form>
    </Modal>
  );
}
