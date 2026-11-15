export default function FlightListSkeleton() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-2xl border border-slate-100 bg-white"
        />
      ))}
    </>
  );
}
