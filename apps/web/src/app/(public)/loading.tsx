export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-6 w-40 rounded-pill" />
      <div className="skeleton mt-4 h-14 w-full max-w-xl rounded-3xl" />
      <div className="skeleton mt-3 h-5 w-full max-w-md rounded-pill" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-72 rounded-[28px]" />
        ))}
      </div>
    </div>
  );
}
