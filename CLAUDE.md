Help me build one polished, reusable React component for my portfolio that shows UI craft and
accessibility (a named requirement in the job I'm targeting). Just the component + a demo page —
half a day, no back end.

GOAL
A generic, typed <DataTable /> component: sortable columns, a text filter, client-side pagination,
and full keyboard accessibility. Demo it with ~100 rows of synthetic capital-project data
(name, sector, region, cost, status).

STACK & CONSTRAINTS
- Vite + React + TypeScript (strict mode, no `any`). Plain CSS or CSS modules — no heavy UI kit.
- Generic typing: DataTable<T> takes a column config so it works for any row shape.
- Accessibility is the point: proper <table> semantics, aria-sort on headers, header buttons are
  keyboard-operable, visible focus states, respects prefers-reduced-motion.
- Sorting handles strings + numbers; filter is debounced; pagination has accessible controls.

BUILD ORDER (commit after each step)
1. Scaffold the Vite React-TS app. Define the Column<T> and DataTable<T> prop types.
2. Render the semantic table from a column config + generic rows.
3. Add sorting (toggle asc/desc/none) with aria-sort and keyboard support.
4. Add the debounced filter and accessible pagination.
5. Build a demo page seeded with synthetic project data.
6. Tests (Vitest + React Testing Library): sorting, filtering, pagination, and keyboard nav.
7. README: usage example with the column config, a11y notes, and a short "design decisions"
   section on the generic typing and the sort/filter approach.

QUALITY BAR
- git init + small, focused commits.
- Keep it genuinely accessible — I should be able to operate the whole table with the keyboard.
- Start by proposing the Column<T> / DataTable<T> type signatures and the file layout, then build
  after I confirm. Ask before adding anything beyond this scope.
