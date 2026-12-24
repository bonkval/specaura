type State = {
  accepted: boolean;
  paymentReview: boolean;
  clinical: boolean;
  allocated: boolean;
  work: boolean;
  quality: boolean;
  total: number;
  paid: number;
  released: boolean;
};
export function orderStatus(s: State) {
  if (s.released) return "Released";
  if (!s.clinical) return "Clinical review required";
  if (!s.accepted) return "Final quote";
  if (s.paymentReview) return "Payment review required";
  if (!s.allocated) return "Awaiting deposit";
  if (!s.work) return "In preparation";
  if (!s.quality) return "Quality check pending";
  if (s.paid < s.total) return "Balance due";
  return "Ready for pickup";
}
export function needsAction(s: State, role: string) {
  if (role === "service") return s.released;
  if (s.released) return false;
  if (role === "clinical") return !s.clinical;
  if (role === "cashier")
    return s.accepted && s.clinical && (s.paymentReview || s.paid < s.total);
  if (!s.accepted || s.paymentReview) return false;
  if (role === "inventory") return s.clinical && s.allocated && !s.work;
  if (role === "quality") return s.clinical && s.work && !s.quality;
  if (role === "release") return orderStatus(s) === "Ready for pickup";
  return false;
}
