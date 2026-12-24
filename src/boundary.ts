import { z } from "zod";
export const origin = "http://127.0.0.1:5174";
export const parentOrigin = "http://127.0.0.1:5183";
export const tone = z.enum(["warm", "cool", "neutral"]);
export const result = z
  .object({ challenge: z.string().length(64), label: tone.nullable() })
  .strict();
export function receive(
  e: MessageEvent,
  source: Window | null,
  challenge: string,
) {
  if (!source || e.origin !== origin || e.source !== source || !challenge)
    return;
  const message = result.safeParse(e.data);
  if (message.success && message.data.challenge === challenge)
    return message.data;
}
