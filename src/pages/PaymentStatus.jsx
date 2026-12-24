import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import StartCountdown from "../components/StartCountdown";
import { COMPANY, PROGRAMS_PATH } from "../config/site";

// The InGage backend sends CCAvenue payments back here with ?order_id=…&kind=course|registration|package[&course=<id>]
// (other gateways' payment links append their own reference parameters)
const REFERENCE_PARAMS = [
  "order_id",
  "payment_id",
  "txnid",
  "transaction_id",
  "cf_order_id",
  "reference",
];

function readPaymentParams() {
  const params = new URLSearchParams(window.location.search);
  const raw = REFERENCE_PARAMS.map((key) => params.get(key)).find(Boolean) || "";
  // Only show plain reference IDs (never echo arbitrary text from the URL)
  const reference = /^[A-Za-z0-9_\-.]{4,64}$/.test(raw) ? raw : "";
  const gatewayStatus = (params.get("status") || "").toLowerCase();
  // a portal course bought online: the learner is already enrolled and can start at once
  const courseBought = params.get("kind") === "course" && /^\d{1,6}$/.test(params.get("course") || "");
  const courseNumber = courseBought ? Number(params.get("course")) : 0;
  const packageBought = params.get("kind") === "package";
  const feePaid = params.get("kind") === "registration"; // the Fee Payment form: the course is open for that email
  return { reference, gatewayStatus, courseBought, courseNumber, packageBought, feePaid };
}

// InGage orders (ING…): ask the server whether the order was really paid, so a typed or shared link cannot show
// "Payment successful" for an unpaid order. Other references, or no answer from the server: the address decides.
function useOrderStatus(reference) {
  const check = /^ING[A-Z0-9]{6,40}$/.test(reference);
  const [status, setStatus] = useState(check ? "checking" : null);
  useEffect(() => {
    if (!check) return undefined;
    let left = false;
    try { sessionStorage.removeItem("sf_ccav_order"); } catch { /* storage blocked */ } // this page already tells the result
    fetch(`/api/payments/ccavenue/status/${encodeURIComponent(reference)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => !left && setStatus(d && d.status ? d.status : null))
      .catch(() => !left && setStatus(null));
    return () => {
      left = true;
    };
  }, [check, reference]);
  return status;
}

export default function PaymentStatus({ outcome = "success", onNavigate }) {
  const { reference, gatewayStatus, courseBought, courseNumber, packageBought, feePaid } = readPaymentParams();
  // A gateway may send users to the success URL with a non-paid status (e.g. cancelled)
  const failedStatuses = ["failed", "failure", "cancelled", "canceled", "expired"];
  const server = useOrderStatus(reference);
  const isSuccess = server
    ? server === "paid"
    : outcome === "success" && !failedStatuses.includes(gatewayStatus);

  if (server === "checking") {
    return (
      <main className="page-status-screen">
        <div className="container page-status-inner" role="status">
          <div className="payment-status-icon" aria-hidden="true">
            <Loader2 size={56} className="payment-status-spin" />
          </div>
          <h1 className="page-status-title">Checking your payment…</h1>
        </div>
      </main>
    );
  }

  const go = (e, path) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <main className="page-status-screen">
      <div className="container page-status-inner">
        <div className={`payment-status-icon ${isSuccess ? "is-success" : "is-failed"}`} aria-hidden="true">
          {isSuccess ? <CheckCircle2 size={56} /> : <XCircle size={56} />}
        </div>

        <h1 className="page-status-title">{isSuccess ? "Payment successful" : "Payment not completed"}</h1>

        {isSuccess && packageBought ? (
          <p className="page-status-text">
            Thank you! Your yearly package is active and the courses you chose are open. Log in to the learning portal
            with the same account to start learning. Your invoice is in Dashboard → Packages.
          </p>
        ) : isSuccess && courseBought ? (
          <p className="page-status-text">
            Thank you! Your payment has been received and you are enrolled. Log in to the learning portal with the same
            account to start your course. Your invoice is in My Learning.
          </p>
        ) : isSuccess && feePaid ? (
          <p className="page-status-text">
            Thank you! Your payment has been received and your course is open. Log in to the learning portal, or sign up,
            with the same email you entered on the payment form to start learning.
          </p>
        ) : isSuccess ? (
          <p className="page-status-text">
            Thank you! Your payment has been received. You will get a confirmation on your registered email or WhatsApp
            within 24 hours, and your program access details within 48 hours.
          </p>
        ) : (
          <p className="page-status-text">
            Your payment was not completed or was cancelled. If money was debited from your account, it will be
            reversed automatically by your bank or payment provider, usually within 5–7 working days.
          </p>
        )}

        {isSuccess && courseBought && <StartCountdown courseNumber={courseNumber} bought />}

        {reference && (
          <p className="payment-status-reference">
            Payment reference: <strong>{reference}</strong>
            <br />
            <span>Please keep this for your records.</span>
          </p>
        )}

        <div className="page-status-actions">
          {isSuccess && (courseBought || packageBought || feePaid) ? (
            <a href="/courses#learn" className="btn btn-primary">
              Start learning
            </a>
          ) : isSuccess ? (
            <a href="/" className="btn btn-primary" onClick={(e) => go(e, "/")}>
              Back to homepage
            </a>
          ) : (
            <a href={courseBought || packageBought ? "/courses" : PROGRAMS_PATH} className="btn btn-primary">
              Try again
            </a>
          )}
          <a href="/contact-us" className="btn btn-secondary" onClick={(e) => go(e, "/contact-us")}>
            Contact support
          </a>
        </div>

        <p className="payment-status-help">
          Questions? Email <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> or call{" "}
          <a href={`tel:${COMPANY.phone}`}>{COMPANY.phoneDisplay}</a>. See our{" "}
          <a href="/cancellation-and-refund-policy" onClick={(e) => go(e, "/cancellation-and-refund-policy")}>
            Cancellation &amp; Refund Policy
          </a>{" "}
          and{" "}
          <a href="/shipping-and-delivery-policy" onClick={(e) => go(e, "/shipping-and-delivery-policy")}>
            Shipping &amp; Delivery Policy
          </a>
          .
        </p>
      </div>
    </main>
  );
}
