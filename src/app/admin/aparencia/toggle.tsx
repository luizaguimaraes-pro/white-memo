'use client';

import { useState } from 'react';

export function Toggle({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  const [checked, setChecked] = useState(defaultChecked ?? false);
  const [prevDefault, setPrevDefault] = useState(defaultChecked);

  if (prevDefault !== defaultChecked) {
    setPrevDefault(defaultChecked);
    setChecked(defaultChecked ?? false);
  }

  return (
    <label className="flex items-center gap-2.5 cursor-pointer">
      <input
        type="checkbox"
        name={name}
        value="on"
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        className="h-4 w-4 rounded-sm border border-line accent-[var(--t-action-primary-bg)] cursor-pointer"
      />
      <span className="text-sm font-medium text-ink-2">{label}</span>
    </label>
  );
}
