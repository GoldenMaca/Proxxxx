import Link from "next/link";
import PurchaseForm from "@/components/PurchaseForm";

const plans = {
  basic: { name: "Basic", price: "$19", slug: "basic" },
  kitchen: { name: "Kitchen", price: "$49", slug: "kitchen" },
  crew: { name: "Crew", price: "$99", slug: "crew" },
};

export default async function PurchasePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: requestedPlan } = await searchParams;
  const selectedPlan = requestedPlan && Object.prototype.hasOwnProperty.call(plans, requestedPlan)
    ? plans[requestedPlan as keyof typeof plans]
    : plans.basic;

  return (
    <main className="purchase-page">
      <header className="purchase-header">
        <Link className="brand" href="/"><span className="brand-icon brand-letter">g</span> GreenCart</Link>
        <Link className="text-button" href="/#plans">Back to plans</Link>
      </header>
      <div className="purchase-layout">
        <section className="purchase-copy">
          <p className="eyebrow">ONE PLAN · ONE BUSINESS</p>
          <h1>Set up your GreenCart plan.</h1>
          <p>This page is a payment-form preview. There is no checkout provider connected, and no subscription will be started.</p>
          <PurchaseForm planName={selectedPlan.name} price={selectedPlan.price} />
        </section>
        <aside className="purchase-summary">
          <p className="eyebrow">PLAN SUMMARY</p>
          <h2>{selectedPlan.name}</h2>
          <div className="purchase-price"><span>Proposed price</span><strong>{selectedPlan.price}<small> / month</small></strong></div>
          <p>One business workspace. Invite the people who work in that business.</p>
          <p className="purchase-setup-note">Plan features, pricing, payment processing, and paid access are not active yet.</p>
          <Link className="text-button" href={`/login?mode=signup&plan=${selectedPlan.slug}`}>Create an account first <span aria-hidden="true">→</span></Link>
        </aside>
      </div>
    </main>
  );
}
