import { useMemo, useState } from 'react';
import type { Column, DataTableProps, SortDirection, SortValue } from './types.ts';
import styles from './DataTable.module.css';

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
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(null);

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

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((c) => c.id === sort.columnId);
    if (!column?.sortValue) return rows;
    const getValue = column.sortValue;
    const factor = sort.direction === 'asc' ? 1 : -1;
    // Copy before sorting so we never mutate the caller's array.
    return [...rows].sort((a, b) => factor * compareValues(getValue(a), getValue(b)));
  }, [rows, columns, sort]);

  return (
    <div className={styles.wrapper}>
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
            {sortedRows.map((row) => (
              <tr key={getRowId(row)}>
                {columns.map((column) => (
                  <td key={column.id} className={alignClass(column.align)}>
                    {column.accessor(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
