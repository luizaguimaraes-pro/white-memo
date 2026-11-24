import * as React from 'react';
import { StorageHealthCardSkeleton } from './storage-health-card';
import { EnvironmentSettingsFormSkeleton } from './environment-settings-form';

export default function AdminAmbienteLoading(): React.JSX.Element {
  return (
    <div className="container-memo py-10" data-testid="admin-ambiente-loading">
      <div className="mb-8 space-y-2 animate-pulse">
        <div className="h-8 w-80 max-w-full rounded-lg bg-surface-2" />
        <div className="h-4 w-full max-w-2xl rounded bg-surface-2/70" />
        <div className="h-4 w-full max-w-xl rounded bg-surface-2/50" />
      </div>

      <StorageHealthCardSkeleton />

      <EnvironmentSettingsFormSkeleton />
    </div>
  );
}
