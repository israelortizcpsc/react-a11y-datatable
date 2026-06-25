import { DataTable } from '../DataTable/DataTable.tsx';
import type { Column } from '../DataTable/types.ts';
import { projects, type Project } from './projects.ts';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const STATUS_CLASS: Record<Project['status'], string> = {
  Planning: 'status status--planning',
  'In Progress': 'status status--progress',
  'On Hold': 'status status--hold',
  Completed: 'status status--done',
};

const columns: Column<Project>[] = [
  {
    id: 'name',
    header: 'Project',
    accessor: (p) => p.name,
    sortValue: (p) => p.name,
  },
  {
    id: 'sector',
    header: 'Sector',
    accessor: (p) => p.sector,
    sortValue: (p) => p.sector,
  },
  {
    id: 'region',
    header: 'Region',
    accessor: (p) => p.region,
    sortValue: (p) => p.region,
  },
  {
    id: 'cost',
    header: 'Cost',
    align: 'right',
    accessor: (p) => currency.format(p.cost),
    sortValue: (p) => p.cost, // numeric — sorts by value, not formatted text
  },
  {
    id: 'status',
    header: 'Status',
    accessor: (p) => <span className={STATUS_CLASS[p.status]}>{p.status}</span>,
    sortValue: (p) => p.status,
  },
];

export function App() {
  return (
    <main className="page">
      <header className="page__header">
        <h1>Accessible DataTable</h1>
        <p className="page__lede">
          A generic, typed <code>&lt;DataTable&gt;</code> with sortable columns,
          a debounced filter, client-side pagination, and full keyboard support.
          Showing {projects.length} synthetic capital projects.
        </p>
        <p className="page__hint">
          Try it with the keyboard: <kbd>Tab</kbd> to a column header, then{' '}
          <kbd>Enter</kbd> or <kbd>Space</kbd> to cycle sort
          ascending&nbsp;→&nbsp;descending&nbsp;→&nbsp;off.
        </p>
      </header>

      <DataTable<Project>
        rows={projects}
        columns={columns}
        getRowId={(p) => p.id}
        caption="Capital projects portfolio"
        pageSize={10}
        filterPlaceholder="Filter by name, sector, region…"
      />
    </main>
  );
}
