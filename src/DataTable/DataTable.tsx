import { useEffect, useId, useMemo, useState } from 'react';
import type { Column, DataTableProps, SortDirection, SortValue } from './types.ts';
import { useDebouncedValue } from './useDebouncedValue.ts';
import styles from './DataTable.module.css';

const FILTER_DEBOUNCE_MS = 250;

interface SortState {
  columnId: string;
  direction: SortDirection;
}

type ColumnAlign = 'left' | 'right' | 'center';

function alignClass(align: ColumnAlign | undefined): string | undefined {
  if (align === 'right') return styles.alignRight;
  if (align === 'center') return styles.alignCenter;
  return undefined;
}

/** Compare two sort values: numbers numerically, everything else as text. */
function compareValues(a: SortValue, b: SortValue): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

/** Map our sort state to the aria-sort token for a given column. */
function ariaSortFor<T>(
  column: Column<T>,
  sort: SortState | null,
): 'ascending' | 'descending' | 'none' | undefined {
  if (!column.sortValue) return undefined;
  if (!sort || sort.columnId !== column.id) return 'none';
  return sort.direction === 'asc' ? 'ascending' : 'descending';
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  caption,
  pageSize = 10,
  filterPlaceholder = 'Filter…',
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const debouncedQuery = useDebouncedValue(query, FILTER_DEBOUNCE_MS);

  const filterId = useId();
  const statusId = useId();

  // Cycle a column's sort: none -> asc -> desc -> none.
  function toggleSort(column: Column<T>): void {
    if (!column.sortValue) return;
    setSort((current) => {
      if (!current || current.columnId !== column.id) {
        return { columnId: column.id, direction: 'asc' };
      }
      if (current.direction === 'asc') {
        return { columnId: column.id, direction: 'desc' };
      }
      return null; // was desc -> clear sort
    });
  }

  // Filtering: match the trimmed query against every sortable column's value.
  const filteredRows = useMemo(() => {
    const needle = debouncedQuery.trim().toLowerCase();
    if (!needle) return rows;
    const searchable = columns.filter((c) => c.sortValue);
    return rows.filter((row) =>
      searchable.some((c) => String(c.sortValue?.(row)).toLowerCase().includes(needle)),
    );
  }, [rows, columns, debouncedQuery]);

  const sortedRows = useMemo(() => {
    if (!sort) return filteredRows;
    const column = columns.find((c) => c.id === sort.columnId);
    if (!column?.sortValue) return filteredRows;
    const getValue = column.sortValue;
    const factor = sort.direction === 'asc' ? 1 : -1;
    // Copy before sorting so we never mutate the input array.
    return [...filteredRows].sort(
      (a, b) => factor * compareValues(getValue(a), getValue(b)),
    );
  }, [filteredRows, columns, sort]);

  const total = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  // Clamp in case results shrank below the current page.
  const currentPage = Math.min(page, pageCount);

  // Reset to the first page whenever the filter changes the result set.
  useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  const start = (currentPage - 1) * pageSize;
  const pageRows = sortedRows.slice(start, start + pageSize);

  const firstShown = total === 0 ? 0 : start + 1;
  const lastShown = Math.min(start + pageSize, total);

  function goToPage(next: number): void {
    setPage(Math.min(Math.max(1, next), pageCount));
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.toolbar}>
        <div className={styles.filterField}>
          <label className={styles.filterLabel} htmlFor={filterId}>
            Filter
          </label>
          <input
            id={filterId}
            type="search"
            className={styles.filterInput}
            placeholder={filterPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-describedby={statusId}
          />
        </div>
        {/* Polite live region announces the result count after filtering. */}
        <p id={statusId} className={styles.resultCount} aria-live="polite">
          {total === 0
            ? 'No results'
            : `Showing ${firstShown}–${lastShown} of ${total}`}
        </p>
      </div>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {columns.map((column) => {
                const ariaSort = ariaSortFor(column, sort);
                const isSortable = Boolean(column.sortValue);
                const isActive = sort?.columnId === column.id;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    className={alignClass(column.align)}
                    aria-sort={ariaSort}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        className={styles.sortButton}
                        onClick={() => toggleSort(column)}
                      >
                        <span>{column.header}</span>
                        <span
                          aria-hidden="true"
                          className={`${styles.sortIndicator} ${
                            isActive ? styles.sortIndicatorActive : ''
                          }`}
                        >
                          {isActive ? (sort?.direction === 'asc' ? '▲' : '▼') : '↕'}
                        </span>
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td className={styles.emptyState} colSpan={columns.length}>
                  No matching rows.
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr key={getRowId(row)}>
                  {columns.map((column) => (
                    <td key={column.id} className={alignClass(column.align)}>
                      {column.accessor(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <nav className={styles.pagination} aria-label="Table pagination">
        <span className={styles.pageStatus}>
          Page {currentPage} of {pageCount}
        </span>
        <div className={styles.pageControls}>
          <button
            type="button"
            className={styles.pageButton}
            onClick={() => goToPage(1)}
            disabled={currentPage <= 1}
            aria-label="First page"
          >
            «
          </button>
          <button
            type="button"
            className={styles.pageButton}
            onClick={() => goToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="Previous page"
          >
            ‹ Prev
          </button>
          <button
            type="button"
            className={styles.pageButton}
            onClick={() => goToPage(currentPage + 1)}
            disabled={currentPage >= pageCount}
            aria-label="Next page"
          >
            Next ›
          </button>
          <button
            type="button"
            className={styles.pageButton}
            onClick={() => goToPage(pageCount)}
            disabled={currentPage >= pageCount}
            aria-label="Last page"
          >
            »
          </button>
        </div>
      </nav>
    </div>
  );
}
