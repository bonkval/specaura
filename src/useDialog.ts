import { useEffect } from "react";
/** Focus the active dialog, trap Tab, and restore the invoking control. */
export function useDialog(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    let frame = requestAnimationFrame(() => {
      const dialog = document.querySelector<HTMLElement>("[role=dialog]");
      dialog
        ?.querySelector<HTMLElement>("button:not(:disabled),input,select")
        ?.focus();
    });
    function trap(e: KeyboardEvent) {
      if (e.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>("[role=dialog]");
      const elements = dialog?.querySelectorAll<HTMLElement>(
        "button:not(:disabled),input:not(:disabled),select:not(:disabled),[href]",
      );
      if (!elements?.length) return;
      const first = elements[0],
        last = elements[elements.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first ||
          !dialog?.contains(document.activeElement))
      ) {
        e.preventDefault();
        last.focus();
      } else if (
        !e.shiftKey &&
        (document.activeElement === last ||
          !dialog?.contains(document.activeElement))
      ) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", trap);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", trap);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);
}
