import { Button } from "@/components/ui/Button";
import { useT } from "@/lib/i18n";

interface PaginationBarProps {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

/** Tier 3 Pattern — Consistent list/table pagination footer. */
export function PaginationBar({
  total,
  page,
  pageSize,
  onPageChange,
}: PaginationBarProps) {
  const t = useT();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-500">
      <span>
        {t("total_entries_page_page_pages", {
          total: total.toLocaleString("th-TH"),
          page: page + 1,
          pages: pageCount,
        })}
      </span>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          disabled={page === 0}
          onClick={() => onPageChange(page - 1)}
        >
          {t("previous")}
        </Button>
        <Button
          variant="secondary"
          disabled={page + 1 >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          {t("next")}
        </Button>
      </div>
    </div>
  );
}
