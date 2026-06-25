import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DataTable } from './DataTable.tsx';
import type { Column } from './types.ts';

interface Row {
  id: number;
  name: string;
  score: number;
}

// Scores chosen so numeric and lexical ordering differ (5 vs 10 vs 100).
const data: Row[] = [
  { id: 1, name: 'Alpha', score: 30 },
  { id: 2, name: 'Bravo', score: 10 },
  { id: 3, name: 'Charlie', score: 100 },
  { id: 4, name: 'Delta', score: 20 },
  { id: 5, name: 'Echo', score: 40 },
  { id: 6, name: 'Foxtrot', score: 5 },
];

const columns: Column<Row>[] = [
  {
    id: 'name',
    header: 'Name',
    accessor: (r) => r.name,
    sortValue: (r) => r.name,
  },
  {
    id: 'score',
    header: 'Score',
    align: 'right',
    accessor: (r) => r.score,
    sortValue: (r) => r.score,
  },
  // Non-sortable column: no sortValue.
  { id: 'note', header: 'Note', accessor: () => '—' },
];

function renderTable(pageSize = 10) {
  return render(
    <DataTable<Row>
      rows={data}
      columns={columns}
      getRowId={(r) => r.id}
      caption="Test rows"
      pageSize={pageSize}
    />,
  );
}

/** Names in the order they currently appear in the table body. */
function bodyNames(): string[] {
  const rows = screen.getAllByRole('row').slice(1); // drop the header row
  return rows.map((row) => within(row).getAllByRole('cell')[0]?.textContent ?? '');
}

describe('DataTable — rendering', () => {
  it('renders a semantic table with a caption and column headers', () => {
    renderTable();
    expect(screen.getByRole('table', { name: 'Test rows' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /score/i })).toBeInTheDocument();
  });

  it('only renders sort buttons for columns with a sortValue', () => {
    renderTable();
    expect(screen.getByRole('button', { name: /name/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /score/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /note/i })).not.toBeInTheDocument();
  });
});

describe('DataTable — sorting', () => {
  it('cycles a column asc -> desc -> none with aria-sort and reorders rows', async () => {
    const user = userEvent.setup();
    renderTable();
    const scoreHeader = screen.getByRole('columnheader', { name: /score/i });
    const scoreButton = screen.getByRole('button', { name: /score/i });

    expect(scoreHeader).toHaveAttribute('aria-sort', 'none');

    // Ascending — numeric, so 5 comes before 10 (not lexical).
    await user.click(scoreButton);
    expect(scoreHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(bodyNames()).toEqual([
      'Foxtrot',
      'Bravo',
      'Delta',
      'Alpha',
      'Echo',
      'Charlie',
    ]);

    // Descending.
    await user.click(scoreButton);
    expect(scoreHeader).toHaveAttribute('aria-sort', 'descending');
    expect(bodyNames()[0]).toBe('Charlie');

    // Back to none — original input order restored.
    await user.click(scoreButton);
    expect(scoreHeader).toHaveAttribute('aria-sort', 'none');
    expect(bodyNames()[0]).toBe('Alpha');
  });

  it('is operable with the keyboard (Tab + Enter/Space)', async () => {
    const user = userEvent.setup();
    renderTable();
    const nameHeader = screen.getByRole('columnheader', { name: /name/i });

    await user.tab(); // focus the filter input
    await user.tab(); // focus the first sort button (Name)
    expect(screen.getByRole('button', { name: /name/i })).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    await user.keyboard(' '); // Space toggles too
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending');
  });
});

describe('DataTable — filtering', () => {
  it('debounces a text filter and narrows the rows', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.type(screen.getByRole('searchbox', { name: /filter/i }), 'char');

    await waitFor(() => expect(bodyNames()).toEqual(['Charlie']));
    expect(screen.getByText(/showing 1–1 of 1/i)).toBeInTheDocument();
  });

  it('shows an empty state when nothing matches', async () => {
    const user = userEvent.setup();
    renderTable();

    await user.type(screen.getByRole('searchbox', { name: /filter/i }), 'zzzzz');

    await waitFor(() =>
      expect(screen.getByText(/no matching rows/i)).toBeInTheDocument(),
    );
    expect(screen.getByText(/no results/i)).toBeInTheDocument();
  });
});

describe('DataTable — pagination', () => {
  it('paginates with accessible controls and disables at the bounds', async () => {
    const user = userEvent.setup();
    renderTable(2); // 6 rows / 2 per page = 3 pages

    const nav = screen.getByRole('navigation', { name: /table pagination/i });
    const prev = within(nav).getByRole('button', { name: /previous page/i });
    const next = within(nav).getByRole('button', { name: /next page/i });
    const last = within(nav).getByRole('button', { name: /last page/i });

    expect(bodyNames()).toEqual(['Alpha', 'Bravo']);
    expect(prev).toBeDisabled();
    expect(within(nav).getByText(/page 1 of 3/i)).toBeInTheDocument();

    await user.click(next);
    expect(bodyNames()).toEqual(['Charlie', 'Delta']);

    await user.click(last);
    expect(bodyNames()).toEqual(['Echo', 'Foxtrot']);
    expect(next).toBeDisabled();
    expect(within(nav).getByText(/page 3 of 3/i)).toBeInTheDocument();
  });

  it('resets to the first page when the filter changes', async () => {
    const user = userEvent.setup();
    renderTable(2);

    await user.click(screen.getByRole('button', { name: /next page/i }));
    expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument();

    await user.type(screen.getByRole('searchbox', { name: /filter/i }), 'a');
    await waitFor(() =>
      expect(screen.getByText(/page 1 of/i)).toBeInTheDocument(),
    );
  });
});
