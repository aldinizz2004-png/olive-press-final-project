interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="d-flex align-items-center justify-content-center gap-3 mt-3 pager" aria-label="Pages">
      <button type="button" className="btn btn-outline-light btn-sm rounded-pill px-3" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span className="small text-body-secondary">
        Page {page} of {totalPages}
      </span>
      <button type="button" className="btn btn-outline-light btn-sm rounded-pill px-3" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </nav>
  );
}
