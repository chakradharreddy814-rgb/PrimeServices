import useDocumentTitle from '../hooks/useDocumentTitle';

function Privacy() {
  useDocumentTitle('Privacy');

  return (
    <article className="legal-page">
      <h1>Privacy</h1>
      <p className="meta">Last updated: November 2026</p>

      <p>
        This page explains, in plain language, what PrimeServices stores and who can see it.
      </p>

      <h2>What we store</h2>
      <p>
        Your name, email, phone number, and a securely hashed password. Customers also have service
        requests and their status. Providers also have their business profile, past-work photos, and
        the verification document they upload.
      </p>

      <h2>Who can see what</h2>
      <ul>
        <li>Public pages show a provider&apos;s business name, city, category, description, photos and reviews.</li>
        <li>Verification documents are visible to admins only and are never returned on public pages.</li>
        <li>Your phone number is only shown to the other person once a request has been accepted.</li>
        <li>Requests are visible to the customer who sent them, the provider they were sent to, and admins.</li>
        <li>Saved providers are private to your account.</li>
      </ul>

      <h2>Why we keep it</h2>
      <p>
        So requests can be sent, accepted, completed and reviewed, so admins can approve providers
        and resolve disputes, and so we can notify you about your own activity.
      </p>

      <h2>Email</h2>
      <p>
        We email you about request updates and password resets. Notifications inside the app cover
        the same events.
      </p>

      <h2>Payments</h2>
      <p>
        PrimeServices does not process payments and never sees your card or bank details. You pay the
        provider directly, using whatever method you both agree on.
      </p>

      <h2>Your choices</h2>
      <p>
        You can edit your name, phone number and provider profile at any time. You can remove your
        past-work photos. To ask for a copy of your data or for your account to be closed, send a
        message through the contact page.
      </p>
    </article>
  );
}

export default Privacy;
