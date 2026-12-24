export const sessionChannel = new BroadcastChannel("clinic-session");
export async function command(action: string, fields: object = {}) {
  const res = await fetch("/api/command", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...fields }),
  });
  if (res.status === 401 && action !== "me")
    window.dispatchEvent(new Event("session-expired"));
  if (!res.ok)
    throw Error("Request declined. Check your access and refresh the order.");
  return res.json();
}
