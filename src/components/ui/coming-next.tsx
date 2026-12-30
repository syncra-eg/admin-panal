import { Construction } from "lucide-react";

export function ComingNext({ text }: { text: string }) {
  return (
    <main className="p-6 flex-1 flex items-center justify-center">
      <div className="bg-surface border border-border-subtle rounded-md p-10 flex flex-col items-center gap-3 text-center max-w-md">
        <span className="w-12 h-12 rounded-md bg-electric-blue-container text-electric-blue-text flex items-center justify-center">
          <Construction className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
        </span>
        <p className="font-body text-body-md text-slate-gray">{text}</p>
      </div>
    </main>
  );
}
