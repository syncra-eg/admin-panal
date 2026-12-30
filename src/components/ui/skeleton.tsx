/** Grey placeholder blocks shown while a page loads. */
export function PageSkeleton() {
  const block = "bg-surface-subtle rounded-md animate-pulse";
  return (
    <div className="p-6 flex flex-col gap-6" aria-busy="true">
      <div className={`${block} h-9 w-72`} />
      <div className="grid grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className={`${block} h-28`} />)}
      </div>
      <div className={`${block} h-80`} />
    </div>
  );
}
