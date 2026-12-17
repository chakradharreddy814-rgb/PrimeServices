export function CardGridSkeleton({ count = 6 }) {
  return (
    <ul className="provider-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <li key={index}>
          <div className="skeleton-card">
            <div className="skeleton-card-head">
              <div className="skeleton skeleton-avatar" />
              <div className="skeleton-lines">
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-line short" />
              </div>
            </div>
            <div className="skeleton-body">
              <div className="skeleton skeleton-line shorter" />
              <div className="skeleton skeleton-line short" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ListSkeleton({ rows = 3 }) {
  return (
    <ul className="skeleton-list" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <li key={index}>
          <div className="skeleton skeleton-line short" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line shorter" />
        </li>
      ))}
    </ul>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="skeleton-table" aria-hidden="true">
      {Array.from({ length: rows }).map((_, row) => (
        <div className="skeleton-table-row" key={row}>
          {Array.from({ length: columns }).map((__, column) => (
            <div className="skeleton skeleton-line" key={column} />
          ))}
        </div>
      ))}
    </div>
  );
}
