import { HELPLINE } from "@/config/replies";

/** On every screen, first in tab order, with no JavaScript needed. */
export function HelpBar() {
  return (
    <a href={`tel:${HELPLINE.number}`} className="sticky top-0 z-30 flex min-h-10 items-center justify-center gap-2 bg-rose px-4 py-2 text-center text-sm font-semibold text-white hover:bg-[#8d1f4b]" data-testid="help-bar">
      Need help now? <span className="underline underline-offset-3">Call {HELPLINE.name} {HELPLINE.number}</span>
    </a>
  );
}
