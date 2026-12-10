import Link from "next/link";
import styles from "./preview.module.css";

const plans = [
  {
    name: "Basic",
    slug: "basic",
    price: "$19",
    description: "One business workspace for keeping a buying list and supplier notes together.",
    includes: "One business · Shared planning cart · Saved lists",
  },
  {
    name: "Kitchen",
    slug: "kitchen",
    price: "$49",
    description: "One business workspace with more room for a team to review the weekly list.",
    includes: "One business · More team access · Review steps",
  },
  {
    name: "Crew",
    slug: "crew",
    price: "$99",
    description: "One business workspace for a larger crew and more involved routines.",
    includes: "One business · More team access · Shared list templates",
  },
];

export default function MissionLanding() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.wordmark} href="/" aria-label="GreenCart home">
          <span className={styles.logo}>g</span>
          greencart
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          <a href="#mission">Our mission</a>
          <a href="#how-it-works">How it works</a>
          <a href="#plans">Plans</a>
        </nav>
        <div className={styles.accountLinks}>
          <Link className={styles.signIn} href="/login">Sign in</Link>
          <Link className={styles.createAccount} href="/login?mode=signup">Create account</Link>
        </div>
      </header>

      <section className={styles.hero} aria-labelledby="mission-heading">
        <div className={styles.heroCopy}>
          <p className={styles.kicker}>FOR THE PEOPLE WHO BUY THE FOOD</p>
          <h1 id="mission-heading">Buying for a kitchen is already a full-time job.</h1>
          <p className={styles.heroText}>
            GreenCart puts the list in one place. Add cases from different
            suppliers, check the pack size, leave a note for your crew, and
            export when you’re ready.
          </p>
          <div className={styles.heroActions}>
            <Link className={styles.primaryAction} href="/login?mode=signup">
              Set up your workspace <span aria-hidden="true">→</span>
            </Link>
            <a className={styles.secondaryAction} href="#how-it-works">See how it works</a>
          </div>
          <p className={styles.heroFootnote}>
            No supplier connection. No order sent. You stay in charge.
          </p>
        </div>
        <div className={styles.photoFrame} role="img" aria-label="Reserved space for a photo of your kitchen or ingredients">
          <span className={styles.photoIndex}>GREEN CART / YOUR KITCHEN</span>
          <div className={styles.photoPrompt}>
            <span className={styles.photoRule} />
            <p>Your kitchen goes here.</p>
            <small>Add a photo when you’re ready.</small>
          </div>
        </div>
      </section>

      <section className={styles.missionSection} id="mission">
        <div className={styles.missionLead}>
          <p className={styles.kicker}>WHY WE’RE BUILDING GREENCART</p>
          <h2>Good service starts before the kitchen opens.</h2>
        </div>
        <div className={styles.missionBody}>
          <p>
            Independent food businesses do a lot of buying in the gaps between
            prep, service, and close. The list gets passed around, quantities
            get guessed, and supplier details live in too many places.
          </p>
          <p>
            We’re building GreenCart to make that part of the work easier to
            see and easier to hand off. One place for what you need, who
            supplies it, how it’s packed, and what the next person should know.
          </p>
          <Link className={styles.inlineAction} href="/login?mode=signup">
            Set up a business workspace <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className={styles.workflow} id="how-it-works">
        <div className={styles.workflowIntro}>
          <p className={styles.kicker}>THE WEEKLY BUY, WITHOUT THE SPREADSHEET CHASE</p>
          <h2>Make the list.<br />Check the cases.<br /><em>Get on with service.</em></h2>
        </div>
        <div className={styles.steps}>
          <article className={styles.step}>
            <span className={styles.stepNumber}>01</span>
            <div>
              <h3>Put the suppliers together.</h3>
              <p>Add produce, dairy, and pantry items to one planning cart. Each item keeps its supplier and pack size.</p>
            </div>
          </article>
          <article className={styles.step}>
            <span className={styles.stepNumber}>02</span>
            <div>
              <h3>Leave the next shift a note.</h3>
              <p>Your crew can see who added an item and what they wrote. Managers can review the list before it’s ready.</p>
            </div>
          </article>
          <article className={styles.step}>
            <span className={styles.stepNumber}>03</span>
            <div>
              <h3>Take the list from there.</h3>
              <p>Export a CSV or mark the list as ordered after you place the order yourself. GreenCart doesn’t contact suppliers.</p>
            </div>
          </article>
        </div>
      </section>

      <section className={styles.supportSection}>
        <div className={styles.supportIntro}>
          <p className={styles.kicker}>MADE FOR THE BUYING THAT HAPPENS BETWEEN EVERYTHING ELSE</p>
          <h2>Support for the people who keep the shelves ready.</h2>
          <p>Not a distributor. Not a replacement for your supplier. A clearer place to plan what your business needs next.</p>
        </div>
        <div className={styles.supportRows}>
          <article>
            <span>01 / RESTAURANTS</span>
            <h3>Keep the weekly shop in one view.</h3>
            <p>Collect produce, dairy, and pantry needs from different suppliers. Keep the case size beside the item so the person placing the order can check it quickly.</p>
          </article>
          <article>
            <span>02 / FOOD TRUCKS</span>
            <h3>Make restock lists that travel with the crew.</h3>
            <p>Save a repeat list, note what needs checking, and give the next shift a useful handoff before the truck heads back out.</p>
          </article>
          <article>
            <span>03 / SMALL TEAMS</span>
            <h3>See who added what, and why.</h3>
            <p>Staff can add items and notes. Managers can review the cart. Owners control workspace access and the in-app cancellation window.</p>
          </article>
        </div>
      </section>

      <section className={styles.boundary}>
        <p className={styles.kicker}>A TOOL FOR YOUR BUYER, NOT ANOTHER MIDDLEMAN</p>
        <div className={styles.boundaryCopy}>
          <h2>The list is yours.<br /><em>The call is yours, too.</em></h2>
          <p>
            Catalog prices and stock are examples, not supplier quotes. GreenCart
            helps your team organize what to ask for; you choose the supplier,
            confirm availability, and place every order yourself.
          </p>
        </div>
      </section>

      <section className={styles.principles}>
        <p className={styles.kicker}>HOW WE WANT THIS TO WORK</p>
        <div className={styles.principlesGrid}>
          <article>
            <span>01</span>
            <h3>Your list stays yours.</h3>
            <p>GreenCart helps organize the information your team enters. It doesn’t choose a supplier or place an order for you.</p>
          </article>
          <article>
            <span>02</span>
            <h3>No automatic substitutions.</h3>
            <p>If something is unavailable, your team can note it and choose a substitute from the catalog. A person confirms every change.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Built around real handoffs.</h3>
            <p>Leave quantities, pack sizes, and short notes where the next person can find them before they call a supplier.</p>
          </article>
        </div>
      </section>

      <section className={styles.pricing} id="plans">
        <div className={styles.pricingIntro}>
          <p className={styles.kicker}>ONE PLAN FOR ONE BUSINESS</p>
          <h2>Pick the room your team needs.</h2>
          <p>
            Each plan is for one business workspace. Invite the people who
            help run that business; create a separate workspace for another
            business. Basic is intended to be the minimum paid plan, with no
            free tier.
          </p>
        </div>
        <div className={styles.planLedger} role="list" aria-label="Proposed GreenCart plans">
          {plans.map((plan, index) => (
            <article className={styles.planRow} key={plan.name} role="listitem">
              <span className={styles.planIndex}>0{index + 1}</span>
              <h3>{plan.name}</h3>
              <strong className={styles.planPrice}>{plan.price}<span> / month</span></strong>
              <p>{plan.description}</p>
              <small>{plan.includes}</small>
              <Link className={styles.planAction} href={`/purchase?plan=${plan.slug}`}>
                Choose {plan.name} <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
          <p className={styles.planNotice}>
            Proposed prices and plan features, for discussion only. Subscription
            checkout and paid access are not implemented yet.
          </p>
        </div>
      </section>

      <section className={styles.questions}>
        <div>
          <p className={styles.kicker}>A FEW PRACTICAL QUESTIONS</p>
          <h2>Clear about what’s ready.</h2>
        </div>
        <div className={styles.questionList}>
          <article>
            <h3>Does GreenCart place orders?</h3>
            <p>No. You export your list or mark it as ordered after placing the order yourself.</p>
          </article>
          <article>
            <h3>Are the listed prices supplier quotes?</h3>
            <p>No. Catalog suppliers, prices, and availability are fictional demonstration data.</p>
          </article>
          <article>
            <h3>Can I add more than one business?</h3>
            <p>Yes. Each workspace represents one business. Switch between workspaces after signing in.</p>
          </article>
          <article>
            <h3>Can I pay for a plan now?</h3>
            <p>The plan and card form are a preview. Payment processing and subscriptions are not connected.</p>
          </article>
        </div>
      </section>

      <footer className={styles.footer}>
        <Link className={styles.wordmark} href="/"><span className={styles.logo}>g</span>greencart</Link>
        <p>Built for the people who keep a kitchen running.</p>
        <Link className={styles.footerAction} href="/login?mode=signup">
          Create a workspace <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </main>
  );
}
