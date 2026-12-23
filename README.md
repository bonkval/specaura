# Specaura for G. Optical

Specaura is an interactive eyewear prototype that follows a customer from choosing frames through order pickup and after-care. The showcase presents each step as a separate phase, so you can follow an order from start to finish or open a phase directly.

## What you can do

- **Browse and compare frames.** Filter by shape and budget, rotate four 3D frame models, and compare up to four selections. Review frame-only or prescription quotes and save your choices in a Style Passport.
- **Try on frames.** Explore the 3D previews or enable the optional camera to see a selected frame follow your face. Camera images and face landmarks are processed in the browser without being saved or uploaded. The preview helps you judge style.
- **Place and prepare an order.** Reserve a frame with a simulated deposit, review a sample prescription or choose a frame-only order, and complete a preparation and quality checklist.
- **Collect an order and record after-care.** Settle the demo balance, verify the collection code, and release the order. Record adjustments, repairs, or approved returns against the order.
- **Explore release checks.** Follow a scripted prescription correction and see which reviews must be repeated before the order can be released.

## How it works

An order created during the showcase carries through the later phases. If you open a staff phase directly, it loads a fictional sample order. Demo progress and the Style Passport are saved in the current browser. Use **Reset** to start the showcase again.

Payments, prescriptions, approvals, and collection codes are simulated. The prototype runs in the browser with React and TypeScript. Three.js renders the frames, and MediaPipe provides face tracking for camera try-on.
