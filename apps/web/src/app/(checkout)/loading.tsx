export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-64 rounded-pill" />
      <div className="skeleton mt-5 h-12 w-72 rounded-2xl" />
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="skeleton h-[520px] rounded-card lg:order-2" />
        <div className="skeleton h-80 rounded-card" />
      </div>
    </div>
  );
}
