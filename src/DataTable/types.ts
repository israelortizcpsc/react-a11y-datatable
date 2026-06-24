import type { ReactNode } from 'react';

/** The value a cell can be sorted/filtered by. Sorting handles strings + numbers. */
export type SortValue = string | number;

/** Direction of an active sort. `none` is represented by the absence of a sort. */
export type SortDirection = 'asc' | 'desc';

export interface Column<T> {
  /** Stable identity for the column — used as React key and to track sort state. */
  id: string;
  /** Visible header label. */
  header: string;
  /**
   * Cell renderer. Receives the whole row so it can format freely
   * (currency, status pills, links, etc.).
   */
  accessor: (row: T) => ReactNode;
  /**
   * Opt a column into sorting + filtering by returning a comparable, raw value.
   * Returning a number keeps numeric columns sorting numerically (not lexically).
   * Omit to make the column non-sortable; it is then excluded from text filtering too.
   */
  sortValue?: (row: T) => SortValue;
  /** Visual alignment of the column's cells. Defaults to `left`. */
  align?: 'left' | 'right' | 'center';
}

export interface DataTableProps<T> {
  /** Generic rows of any shape. */
  rows: T[];
  /** Column config drives rendering, sorting, filtering, and a11y. */
  columns: Column<T>[];
  /** Stable per-row key — required for correct React reconciliation and a11y. */
  getRowId: (row: T) => string | number;
  /** Accessible name for the table, rendered as a <caption>. */
  caption: string;
  /** Rows shown per page. Defaults to 10. */
  pageSize?: number;
  /** Placeholder text for the filter input. Defaults to "Filter…". */
  filterPlaceholder?: string;
}
