'use client';

import * as React from 'react';
import { HiOutlineKey, HiOutlineBuildingOffice2, HiOutlineArrowPathRoundedSquare } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { IssueLicenseModal } from '@/components/forms/issue-license-modal';
import { CreateClientModal } from '@/components/forms/create-client-modal';
import { PublishReleaseModal } from '@/components/forms/publish-release-modal';

export interface DashboardClientActionsProps {
  readonly clients: ReadonlyArray<{ id: string; name: string; slug: string }>;
  readonly showIssueLicense?: boolean;
  readonly showCreateClient?: boolean;
  readonly showPublishRelease?: boolean;
}

export function DashboardClientActions({
  clients,
  showIssueLicense = true,
  showCreateClient = false,
  showPublishRelease = false,
}: DashboardClientActionsProps): React.JSX.Element {
  const [isLicenseModalOpen, setIsLicenseModalOpen] = React.useState(false);
  const [isClientModalOpen, setIsClientModalOpen] = React.useState(false);
  const [isReleaseModalOpen, setIsReleaseModalOpen] = React.useState(false);

  return (
    <>
      <div className="flex items-center gap-3">
        {showCreateClient && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsClientModalOpen(true)}
            icon={<HiOutlineBuildingOffice2 className="size-4 text-indigo-400" />}
          >
            Cadastrar Instituição
          </Button>
        )}

        {showPublishRelease && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setIsReleaseModalOpen(true)}
            icon={<HiOutlineArrowPathRoundedSquare className="size-4 text-cyan-400" />}
          >
            Nova Release
          </Button>
        )}

        {showIssueLicense && (
          <Button
            type="button"
            variant="primary"
            onClick={() => setIsLicenseModalOpen(true)}
            icon={<HiOutlineKey className="size-4" />}
          >
            Emitir Nova Licença
          </Button>
        )}
      </div>

      <IssueLicenseModal
        isOpen={isLicenseModalOpen}
        onClose={() => setIsLicenseModalOpen(false)}
        clients={clients}
      />

      <CreateClientModal
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
      />

      <PublishReleaseModal
        isOpen={isReleaseModalOpen}
        onClose={() => setIsReleaseModalOpen(false)}
      />
    </>
  );
}
