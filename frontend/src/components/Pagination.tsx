export default function Pagination({
  page,
  total,
  size = 10,
  onChange,
}: {
  page: number;
  total: number;
  size?: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="ent-pagination">
      <span>
        {total} {total === 1 ? "registro" : "registros"} · {size} por página
      </span>
      <div className="ent-pagination-controls">
        <button
          type="button"
          className="ent-page-btn"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          ‹
        </button>
        <span>
          {page} / {pages}
        </span>
        <button
          type="button"
          className="ent-page-btn"
          aria-label="Próxima página"
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          ›
        </button>
      </div>
    </div>
  );
}
