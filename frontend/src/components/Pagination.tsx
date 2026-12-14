interface PaginationProps {
  page: number;
  totalPages: number;
  disabled: boolean;
  onPageChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, disabled, onPageChange }: PaginationProps) {
  return (
    <div style={{ marginTop: 12 }}>
      <button type="button" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button>
      <span> Page {page} of {Math.max(1, totalPages)} </span>
      <button type="button" disabled={disabled || page >= totalPages} onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  );
}
