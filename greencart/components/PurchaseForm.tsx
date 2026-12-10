"use client";

export default function PurchaseForm({
  planName,
  price,
}: {
  planName: string;
  price: string;
}) {
  return (
    <section className="purchase-form-wrap" aria-labelledby="payment-preview-heading">
      <h2 id="payment-preview-heading">Payment details</h2>
      <p className="payment-preview-warning" role="note">
        Preview only. Don’t enter a real card number. These fields are not sent
        anywhere or saved, and payment processing is not connected.
      </p>
      <form className="purchase-form" onSubmit={(event) => event.preventDefault()}>
        <label htmlFor="cardholder">Name on card</label>
        <input id="cardholder" autoComplete="off" placeholder="Name as shown on card" />
        <label htmlFor="card-number">Card number</label>
        <input id="card-number" inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000 0000" />
        <div className="purchase-field-pair">
          <div>
            <label htmlFor="card-expiry">Expiration date</label>
            <input id="card-expiry" inputMode="numeric" autoComplete="off" placeholder="MM / YY" />
          </div>
          <div>
            <label htmlFor="card-security">Security code</label>
            <input id="card-security" inputMode="numeric" autoComplete="off" placeholder="000" />
          </div>
        </div>
        <button className="button button-dark full-width" type="button" disabled>
          Payment setup not connected
        </button>
        <p className="purchase-setup-note">{planName} · {price} per month proposed · no charge will be made.</p>
      </form>
    </section>
  );
}
