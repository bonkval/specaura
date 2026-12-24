import { useEffect, useRef, useState } from "react";
import { origin, receive } from "./boundary";
import { command } from "./api";
let withdrawal: Promise<unknown> = Promise.resolve();
function withdraw(challenge: string) {
  withdrawal = command("withdraw", { challenge }).catch(() => {});
}
export default function Capture({
  frame,
  close,
}: {
  frame: number;
  close: (label?: string) => void;
}) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [challenge, setChallenge] = useState("");
  const alive = useRef(false);
  const grant = useRef("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    function message(e: MessageEvent) {
      const reply = receive(
        e,
        iframe.current?.contentWindow ?? null,
        challenge,
      );
      if (!active || !reply) return;
      active = false;
      if (!reply.label) return close();
      command("label", reply)
        .then(() => {
          if (alive.current) close(reply.label!);
        })
        .catch(() => {
          if (alive.current) close();
        });
    }
    window.addEventListener("message", message);
    return () => {
      active = false;
      window.removeEventListener("message", message);
    };
  }, [challenge, close]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (grant.current) withdraw(grant.current);
    };
  }, []);
  return (
    <dialog
      aria-label="Camera and privacy"
      className="modal-backdrop camera-consent"
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={() => close()}
    >
      {challenge ? (
        <iframe
          className="sheen-loading"
          title="Fitting room"
          ref={iframe}
          src={origin}
          width="95%"
          height="95%"
          allow="camera"
          sandbox="allow-scripts allow-same-origin"
          onLoad={(event) => {
            event.currentTarget.classList.remove("sheen-loading");
            iframe.current?.contentWindow?.postMessage(
              { challenge, consent: true, frame },
              origin,
            );
          }}
        />
      ) : (
        <form
          className="terms-dialog"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            try {
              await withdrawal;
              if (!alive.current) return;
              const response = await command("consent", {
                notice: "1",
                terms: true,
                privacy: true,
              });
              if (!alive.current) {
                withdraw(response.challenge);
                return;
              }
              grant.current = response.challenge;
              setChallenge(response.challenge);
            } catch {
              setBusy(false);
              setError("Camera unavailable. Continue manually.");
            }
          }}
        >
          <h2>Camera Use Terms & Conditions</h2>
          <p>
            Use your camera for optional frame previews and color suggestions.
            Stop at any time.
          </p>
          <label>
            <input required type="checkbox" /> I agree to camera use.
          </label>
          <h2>Privacy Notice</h2>
          <p>
            Video and measurements stay on this device and are discarded when
            you stop. We record consent and only receive a color label if you
            choose to share it.
          </p>
          <label>
            <input required type="checkbox" /> I acknowledge the privacy notice.
          </label>
          <button disabled={busy} className="opt-action">
            Continue
          </button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      <button className="secondary" onClick={() => close()}>
        {challenge ? "Withdraw consent" : "Skip"}
      </button>
    </dialog>
  );
}
