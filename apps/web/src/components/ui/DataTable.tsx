interface DataTableProps {
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
}

/** Tier 2 Core Primitive — Standardized table frame with horizontal touch scroll and dark cell grid. */
export function DataTable({ ariaLabel, children, className = "" }: DataTableProps) {
  return (
    <div className={`table-frame ${className}`}>
      <table aria-label={ariaLabel} className="w-full border-collapse text-sm">
        {children}
      </table>
    </div>
  );
}
