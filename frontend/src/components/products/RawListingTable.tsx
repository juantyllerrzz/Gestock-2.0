import { useMemo, useState } from 'react';
import { Card } from '../ui/Card';

interface RawListingTableProps {
  rows: Record<string, unknown>[];
  emptyMessage: string;
}

type StockFilter = 'ALL' | 'AVAILABLE' | 'LOW' | 'OUT';

export function RawListingTable({ rows, emptyMessage }: RawListingTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedColumn, setSelectedColumn] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');

  const columns = useMemo(
    () => (rows.length > 0 ? Object.keys(rows[0]) : []),
    [rows]
  );

  const hasCategoryColumn = columns.includes('categoryId');
  const hasStockColumns =
    columns.includes('currentStock') && columns.includes('minStock');

  const categoryOptions = useMemo(() => {
    if (!hasCategoryColumn) return [];
    const unique = new Set<string>();
    rows.forEach((row) => {
      if (row.categoryId !== null && row.categoryId !== undefined) {
        unique.add(String(row.categoryId));
      }
    });
    return Array.from(unique);
  }, [rows, hasCategoryColumn]);

  const filteredRows = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesText =
        !query ||
        (selectedColumn === 'ALL'
          ? columns.some((col) =>
              String(row[col] ?? '')
                .toLowerCase()
                .includes(query)
            )
          : String(row[selectedColumn] ?? '')
              .toLowerCase()
              .includes(query));

      const matchesCategory =
        !hasCategoryColumn ||
        selectedCategory === 'ALL' ||
        String(row.categoryId ?? '') === selectedCategory;

      let matchesStock = true;
      if (hasStockColumns && stockFilter !== 'ALL') {
        const current = Number(row.currentStock ?? 0);
        const min = Number(row.minStock ?? 0);

        if (stockFilter === 'OUT') {
          matchesStock = current === 0;
        } else if (stockFilter === 'LOW') {
          matchesStock = current > 0 && current <= min;
        } else if (stockFilter === 'AVAILABLE') {
          matchesStock = current > min;
        }
      }

      return matchesText && matchesCategory && matchesStock;
    });
  }, [
    rows,
    columns,
    searchTerm,
    selectedColumn,
    selectedCategory,
    stockFilter,
    hasCategoryColumn,
    hasStockColumns,
  ]);

  if (rows.length === 0) {
    return (
      <Card>
        <p className="text-sm text-ink-muted">{emptyMessage}</p>
      </Card>
    );
  }

  function formatValue(value: unknown) {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
      return new Date(value).toLocaleDateString('es-CO');
    }
    return String(value);
  }

  const hasActiveFilters =
    searchTerm !== '' ||
    selectedColumn !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    stockFilter !== 'ALL';

  function handleResetFilters() {
    setSearchTerm('');
    setSelectedColumn('ALL');
    setSelectedCategory('ALL');
    setStockFilter('ALL');
  }

  return (
    <div className="space-y-4">
  
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar producto, SKU, descripción..."
            className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />

          <select
            value={selectedColumn}
            onChange={(e) => setSelectedColumn(e.target.value)}
            className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-ink focus:outline-none"
          >
            <option value="ALL">Todas las columnas</option>
            {columns.map((col) => (
              <option key={col} value={col}>
                Columna: {col}
              </option>
            ))}
          </select>

          {hasCategoryColumn && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-ink focus:outline-none"
            >
              <option value="ALL">Todas las categorías</option>
              {categoryOptions.map((catId) => (
                <option key={catId} value={catId}>
                  {catId}
                </option>
              ))}
            </select>
          )}

          {hasStockColumns && (
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              className="w-full rounded-lg border border-border bg-transparent px-3 py-2 text-sm text-ink focus:outline-none"
            >
              <option value="ALL">Todo el stock</option>
              <option value="AVAILABLE">Stock normal (&gt; mín.)</option>
              <option value="LOW">Stock bajo (≤ mín.)</option>
              <option value="OUT">Sin stock (0)</option>
            </select>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-ink-muted">
              {filteredRows.length} de {rows.length}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Tabla SQL */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="whitespace-nowrap px-5 py-3 font-medium">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-5 py-6 text-center text-sm text-ink-muted"
                  >
                    No se encontraron registros que coincidan con el filtro.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, i) => (
                  <tr
                    key={String(row.sku ?? i)}
                    className="border-b border-border/60 last:border-0"
                  >
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="whitespace-nowrap px-5 py-3.5 font-mono text-ink-muted"
                      >
                        {formatValue(row[col])}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}