// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CollectionPicker } from '../collection-picker';
import { GroupPicker } from '../group-picker';

describe('CollectionPicker', () => {
  const dummyCollections = [
    { id: 'c1', title: 'Ata dos Congressos', groupName: 'Congressos' },
    { id: 'c2', title: 'Campanhas Eleitorais', groupName: 'Eleições' },
    { id: 'c3', title: 'Zoológico de Ideias', groupName: 'Diversos' },
  ];

  it('posiciona a coleção selecionada no topo da listagem', () => {
    // Selecionando 'c3' (Zoológico), que alfabeticamente seria a última
    render(
      <CollectionPicker
        collections={dummyCollections}
        selected={['c3']}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes[0].value).toBe('c3');
    expect(checkboxes[0].checked).toBe(true);

    const labels = screen.getAllByRole('checkbox').map(
      (input) => input.closest('label')?.textContent
    );
    expect(labels[0]).toContain('Zoológico de Ideias');
  });

  it('move o item para o topo ao ser marcado pelo usuário', () => {
    render(
      <CollectionPicker
        collections={dummyCollections}
        selected={[]}
      />
    );

    // Antes de marcar, a primeira é 'Ata dos Congressos'
    let checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes[0].value).toBe('c1');

    // Clica em 'c3'
    const c3Checkbox = checkboxes.find((cb) => cb.value === 'c3');
    expect(c3Checkbox).toBeDefined();
    fireEvent.click(c3Checkbox!);

    // Após marcar, 'c3' vai para o topo
    checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes[0].value).toBe('c3');
    expect(checkboxes[0].checked).toBe(true);
  });
});

describe('GroupPicker', () => {
  const dummyGroups = [
    { id: 'g1', name: 'Comemorações' },
    { id: 'g2', name: 'Conferências' },
    { id: 'g3', name: 'Movimento Institucional' },
  ];

  it('posiciona o agrupamento selecionado no topo da listagem', () => {
    render(
      <GroupPicker
        groups={dummyGroups}
        selected={['g3']}
      />
    );

    const checkboxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    expect(checkboxes[0].value).toBe('g3');
    expect(checkboxes[0].checked).toBe(true);
    expect(screen.getByText('Movimento Institucional')).toBeInTheDocument();
  });
});

