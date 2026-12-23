import { useState } from "react";
import { useDialog } from "./useDialog";
export default function Terms({ accept }: { accept: () => void }) {
  useDialog(true);
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="modal-backdrop terms-backdrop">
      <section
        className="terms-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-title"
      >
        <img
          className="terms-logo"
          src="/brand/g-optical-original.png"
          alt="G Optical"
        />
        <h2 id="terms-title">Terms & Conditions</h2>
        <div className="terms-copy">
          <p>
            This showcase uses fictional records and simulated payments and
            approvals. No real payment is taken.
          </p>
          <p>
            Camera try-on is optional. Starting the camera requests browser
            permission. Video and face landmarks are processed on your device
            and are not saved or uploaded. Frame previews and style suggestions
            are not clinical measurements.
          </p>
          <p>
            Orders and preferences are saved in this browser. Reset clears
            showcase records. The security sequence is a simulation, without
            production enforcement or tamper-proof logging.
          </p>
        </div>
        <label className="terms-agreement">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          I agree to the Terms & Conditions
        </label>
        <button className="primary" disabled={!agreed} onClick={accept}>
          Continue
        </button>
      </section>
    </div>
  );
}
