export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-5 w-40 rounded-pill" />
      <div className="skeleton mt-3 h-11 w-64 rounded-2xl" />
      <div className="skeleton mt-6 h-11 w-full max-w-md rounded-pill" />
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton h-44 rounded-card" />
        ))}
      </div>
    </div>
  );
}
