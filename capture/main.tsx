import { createRoot } from "react-dom/client";
import { z } from "zod";
import Camera from "../src/Camera";
import { variantFor, catalogSize } from "../src/variants";
import { parentOrigin } from "../src/boundary";
import "../src/styles.css";
import "../src/macos.css";
import "./fitting.css";
let started = false;
window.addEventListener("message", (e) => {
  if (started || e.origin !== parentOrigin || e.source !== parent) return;
  const parsed = z
    .object({
      challenge: z.string().length(64),
      consent: z.literal(true),
      frame: z.int().positive().max(catalogSize),
    })
    .strict()
    .safeParse(e.data);
  if (!parsed.success) return;
  started = true;
  const root = createRoot(document.getElementById("root")!);
  function finish(label: string | null) {
    root.unmount();
    parent.postMessage(
      { challenge: parsed.data!.challenge, label },
      parentOrigin,
    );
  }
  const initial = variantFor(parsed.data.frame);
  const models = new Map([[initial.shape, initial]]);
  for (let id = 1; id <= catalogSize; id++) {
    const item = variantFor(id);
    if (!models.has(item.shape)) models.set(item.shape, item);
  }
  root.render(
    <Camera
      guided
      initialProduct={initial}
      previewDesigns={[...models.values()]}
      close={() => finish(null)}
      suggest={finish}
    />,
  );
});
