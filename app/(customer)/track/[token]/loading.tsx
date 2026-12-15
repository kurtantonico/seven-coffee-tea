/** Instant skeleton so the Orders tab responds on tap while the order loads. */
export default function Loading() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-busy="true" aria-label="Loading your order">
      <div className="card flex flex-col gap-3">
        <div className="h-4 w-40 rounded-full bg-surface" />
        <div className="h-9 w-52 rounded-full bg-surface" />
        <div className="h-7 w-36 rounded-full bg-surface" />
      </div>
      <div className="card flex flex-col gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-surface" />
            <div className="h-4 w-28 rounded-full bg-surface" />
          </div>
        ))}
      </div>
      <div className="card h-32" />
    </div>
  );
}
