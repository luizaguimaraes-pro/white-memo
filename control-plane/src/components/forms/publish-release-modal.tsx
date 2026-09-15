'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { HiOutlineArrowPathRoundedSquare } from 'react-icons/hi2';
import { Modal } from '@/components/ui/modal';
import { Field, TextArea } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  releaseFormSchema,
  RELEASE_CHANNELS,
  RELEASE_CHANNEL_LABELS,
  RELEASE_CRITICALITIES,
  RELEASE_CRITICALITY_LABELS,
  type ReleaseFormValues,
} from '@/lib/schemas/license';
import { publishReleaseAction } from '@/app/actions/control-actions';

export interface PublishReleaseModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function PublishReleaseModal({
  isOpen,
  onClose,
}: PublishReleaseModalProps): React.JSX.Element {
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ReleaseFormValues>({
    resolver: zodResolver(releaseFormSchema),
    defaultValues: {
      version: '',
      channel: 'STABLE',
      criticality: 'RECOMMENDED',
      releaseNotes: '',
      minDbVersion: '1.0.0',
      downloadUrl: '',
      checksumSha256: '',
    },
  });

  const onSubmit = async (data: ReleaseFormValues) => {
    setIsSubmitting(true);
    try {
      const res = await publishReleaseAction(data);
      if (res.success) {
        toast.success(`Release ${res.data.version} publicada com sucesso!`);
        reset();
        onClose();
      } else {
        toast.error(res.error || 'Erro ao publicar release.');
      }
    } catch {
      toast.error('Erro ao conectar ao servidor central.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const channelOptions = RELEASE_CHANNELS.map((c) => ({
    value: c,
    label: RELEASE_CHANNEL_LABELS[c],
  }));

  const criticalityOptions = RELEASE_CRITICALITIES.map((cr) => ({
    value: cr,
    label: RELEASE_CRITICALITY_LABELS[cr],
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Publicar Nova Versão de Software"
      description="Disponibilização de pacotes de atualização para instâncias na rede."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field
            label="Número da Versão (SemVer)"
            placeholder="Ex: 1.5.1"
            error={errors.version?.message}
            required
            {...register('version')}
          />

          <Controller
            name="channel"
            control={control}
            render={({ field }) => (
              <SelectField
                label="Canal de Distribuição"
                options={channelOptions}
                value={field.value}
                onValueChange={field.onChange}
                error={errors.channel?.message}
                required
              />
            )}
          />

          <Controller
            name="criticality"
            control={control}
            render={({ field }) => (
              <SelectField
                label="Grau de Criticidade"
                options={criticalityOptions}
                value={field.value}
                onValueChange={field.onChange}
                error={errors.criticality?.message}
                required
              />
            )}
          />
        </div>

        <TextArea
          label="Notas da Versão (Release Notes / Changelog)"
          placeholder="Ex: - Otimização dos índices de busca GIN&#10;- Atualização de patches de segurança&#10;- Correções no leitor de acervo digital"
          rows={4}
          error={errors.releaseNotes?.message}
          required
          {...register('releaseNotes')}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field
            label="URL do Pacote de Distribuição"
            placeholder="Ex: https://releases.proempresa.com.br/white-memo-v1.5.1.tar.gz"
            error={errors.downloadUrl?.message}
            {...register('downloadUrl')}
          />

          <Field
            label="Checksum SHA-256 (64 hex)"
            placeholder="Ex: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
            error={errors.checksumSha256?.message}
            {...register('checksumSha256')}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            icon={<HiOutlineArrowPathRoundedSquare className="size-4" />}
          >
            Publicar Release
          </Button>
        </div>
      </form>
    </Modal>
  );
}
