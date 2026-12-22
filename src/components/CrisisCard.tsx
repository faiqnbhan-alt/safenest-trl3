import { HELPLINE } from "@/config/replies";

/** Needs no network and no AI. Announced immediately to screen readers. */
export function CrisisCard({ children }: { children?: React.ReactNode }) {
  return (
    <section role="alert" data-testid="crisis-card" className="on-plum rounded-2xl bg-rose p-5 text-white">
      <h2 className="text-xl">You deserve support right now</h2>
      <p className="mt-1">Please talk to a real person. If you are in immediate danger, go to someone near you.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <a href={`tel:${HELPLINE.number}`} className="btn bg-white text-lg text-rose hover:bg-lavender">Call {HELPLINE.name} {HELPLINE.number}</a>
        {children}
      </div>
    </section>
  );
}
