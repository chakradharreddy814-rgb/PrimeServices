import useDocumentTitle from '../hooks/useDocumentTitle';

function Terms() {
  useDocumentTitle('Terms of use');

  return (
    <article className="legal-page">
      <h1>Terms of use</h1>
      <p className="meta">Last updated: November 2026</p>

      <p>
        PrimeServices is a directory that helps people find local service providers. We connect
        customers and providers — we do not perform the work ourselves.
      </p>

      <h2>Payments happen directly between you and the provider</h2>
      <p>
        PrimeServices does not take payments, hold money, or handle refunds. You agree the price and
        the payment method directly with the provider, and you pay them directly. Any payment
        problem is between you and the other person.
      </p>

      <h2>Accounts</h2>
      <p>
        Give accurate details when you register and keep your password private. You are responsible
        for what happens on your account. One person, one account.
      </p>

      <h2>Requests and confirmations</h2>
      <p>
        A request is not a booking until the provider accepts it. Providers can decline a request.
        When a provider marks work complete, the customer confirms whether the work was actually
        done. Reviews can only be left after that confirmation.
      </p>

      <h2>Providers</h2>
      <p>
        Providers must send a verification document and be approved by an admin before appearing in
        search. Approval means we reviewed the document — it is not a guarantee of quality or of any
        particular result. Providers must describe their services honestly and must not accept work
        they cannot do.
      </p>

      <h2>Reviews and replies</h2>
      <p>
        Reviews must describe your own experience. Providers may write one reply per review. We may
        remove content that is abusive, misleading, or not about a real job.
      </p>

      <h2>Reports and disputes</h2>
      <p>
        Customers can report a provider, and customers can dispute work marked complete. An admin
        reviews disputes and can add a resolution note that both sides can see. Serious or repeated
        problems can lead to a provider being suspended.
      </p>

      <h2>Acceptable use</h2>
      <p>
        Do not impersonate anyone, upload documents that are not yours, scrape the site, or use it to
        harass people. Do not use the contact form to send spam.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms as the service grows. Continuing to use PrimeServices after a
        change means you accept the updated terms.
      </p>
    </article>
  );
}

export default Terms;
