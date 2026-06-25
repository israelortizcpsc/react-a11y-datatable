# react-a11y-datatable

A generic, fully-typed **`<DataTable />`** for React + TypeScript with sortable
columns, a debounced text filter, client-side pagination, and **accessibility as
a first-class feature** — the whole table is operable with the keyboard and
exposes correct semantics to assistive technology.

It ships as a single component driven by a column config, so it works for any row
shape, plus a demo page seeded with ~100 synthetic capital-project rows.

![Walkthrough: sorting by cost, filtering, and paging through the table](docs/demo.gif)

<p align="center"><sub>Sort cycles asc → desc → off, the filter is debounced, and pagination resets on a new query.</sub></p>

### Screens

| Overview | Sorted by cost (desc) | Filtered |
| --- | --- | --- |
| ![Default table view](docs/overview.png) | ![Rows sorted by cost descending](docs/sorted-by-cost.png) | ![Table filtered to the Energy sector](docs/filtered.png) |

```
src/
  DataTable/
    DataTable.tsx          # the component
    DataTable.module.css   # scoped styles: focus rings, reduced-motion
    types.ts               # Column<T>, DataTableProps<T>
    useDebouncedValue.ts   # debounce hook for the filter
    DataTable.test.tsx     # Vitest + RTL: sort, filter, paginate, keyboard
  demo/
    App.tsx                # demo page + column config
    projects.ts            # deterministic synthetic data
    demo.css
```

## Getting started

```bash
npm install
npm run dev        # start the demo at the printed localhost URL
npm test           # run the test suite (Vitest + React Testing Library)
npm run build      # type-check (strict) + production build
```

Requires Node 20+.

The README media (`docs/*.png`, `docs/demo.gif`) is generated from the live demo
with `npm run media` (Playwright + a pure-JS GIF encoder; run `npx playwright
install chromium` once first, with the dev server running).

## Usage

Define your row type, describe each column once, and render. A column becomes
**sortable and filterable simply by giving it a `sortValue`** — there is no
separate flag to keep in sync.

```tsx
import { DataTable } from './DataTable/DataTable';
import type { Column } from './DataTable/types';

interface Project {
  id: string;
  name: string;
  sector: string;
  cost: number;
  status: 'Planning' | 'In Progress' | 'On Hold' | 'Completed';
}

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const columns: Column<Project>[] = [
  { id: 'name', header: 'Project', accessor: (p) => p.name, sortValue: (p) => p.name },
  { id: 'sector', header: 'Sector', accessor: (p) => p.sector, sortValue: (p) => p.sector },
  {
    id: 'cost',
    header: 'Cost',
    align: 'right',
    accessor: (p) => currency.format(p.cost), // formatted for display…
    sortValue: (p) => p.cost,                 // …but sorts on the raw number
  },
  {
    id: 'status',
    header: 'Status',
    accessor: (p) => <span className={`pill pill--${p.status}`}>{p.status}</span>,
    sortValue: (p) => p.status,
  },
];

<DataTable<Project>
  rows={projects}
  columns={columns}
  getRowId={(p) => p.id}
  caption="Capital projects portfolio"
  pageSize={10}
  filterPlaceholder="Filter by name, sector…"
/>;
```

### Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `rows` | `T[]` | — | Your data, any shape. Never mutated. |
| `columns` | `Column<T>[]` | — | Column config (below). |
| `getRowId` | `(row: T) => string \| number` | — | Stable key per row. |
| `caption` | `string` | — | Accessible name, rendered as `<caption>`. |
| `pageSize` | `number` | `10` | Rows per page. |
| `filterPlaceholder` | `string` | `"Filter…"` | Filter input placeholder. |

### `Column<T>`

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` | Stable identity / React key. |
| `header` | `string` | Visible header label. |
| `accessor` | `(row: T) => ReactNode` | Cell content — format freely. |
| `sortValue?` | `(row: T) => string \| number` | Present ⇒ column is sortable **and** searchable. Omit ⇒ display-only. |
| `align?` | `'left' \| 'right' \| 'center'` | Cell alignment. |

## Accessibility notes

- **Native table semantics.** Real `<table>`/`<caption>`/`<thead>`/`<tbody>`,
  with `scope="col"` on every header so screen readers announce
  column → cell relationships.
- **Sortable headers are real `<button>`s.** They are reachable with `Tab` and
  toggle with both `Enter` and `Space` for free — no custom key handling, no
  `tabindex` juggling. Sort cycles **ascending → descending → off**.
- **`aria-sort`** is set on each `<th>` (`ascending` / `descending` / `none`),
  so the current sort is exposed programmatically. The arrow glyph is
  `aria-hidden` — it's purely decorative, not the source of truth.
- **Live result count.** An `aria-live="polite"` region tied to the filter via
  `aria-describedby` announces "Showing X–Y of N" / "No results" as you type.
- **Pagination is a labelled landmark.** Controls live in
  `<nav aria-label="Table pagination">`; First/Prev/Next/Last each have an
  `aria-label` and become `disabled` at the bounds.
- **Visible focus.** Every interactive element has a high-contrast
  `:focus-visible` outline.
- **Motion.** The only transition is gated behind
  `@media (prefers-reduced-motion: reduce)`.

## Design decisions

**Generic typing via a column config.** `DataTable<T>` is driven entirely by
`Column<T>[]`, so one component handles any row shape with full type inference at
the call site and **no `any`** (TypeScript `strict`, plus `noUncheckedIndexedAccess`
and `exactOptionalPropertyTypes`). The component-internal helpers are generic so
variance stays sound under those flags.

**`accessor` vs. `sortValue` — display and data are separate.** `accessor`
returns a `ReactNode` for rich cells (currency, status pills, links), while
`sortValue` returns a raw `string | number`. That split is what lets a
"$1,200,000" cell sort numerically instead of lexically, and keeps filtering
matching the underlying value rather than rendered markup.

**Sortability is data-driven, not a boolean.** A column is sortable/searchable
**iff** it has a `sortValue`. One source of truth means no "sortable but no
comparator" bugs.

**Sorting & filtering are pure and memoized.** Filter → sort → paginate is a
derived pipeline (`useMemo`), recomputed only when inputs change. Sorting copies
the array first, so the caller's `rows` are never mutated. Numbers compare
numerically; strings use locale-aware comparison (`numeric: true`).

**Debounced filter.** Keystrokes update controlled input state immediately
(responsive typing) but the expensive filter runs off a 250 ms `useDebouncedValue`
hook. The current page resets on a new query and is clamped when results shrink.

**Plain CSS modules.** Scoped, dependency-free styling themeable through CSS
custom properties (`--dt-*`) — no UI kit, in line with the "show UI craft"
goal.

## Tests

`npm test` runs the Vitest + React Testing Library suite, which covers sorting
(including numeric vs. lexical order and the asc/desc/none cycle), keyboard
operation (`Tab` + `Enter`/`Space`), debounced filtering and the empty state, and
pagination (bounds, disabled controls, page reset on filter). Tests assert
against accessible roles and `aria-sort`, so they double as accessibility checks.
