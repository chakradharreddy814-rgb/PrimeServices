const STEPS = [
  { key: 'sent', label: 'Sent' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'completed', label: 'Completed' },
  { key: 'confirmed', label: 'Confirmed' }
];

// How far along the happy path each status is. Everything below the reached
// index is done, the next step is the one being waited on.
const REACHED = { pending: 0, accepted: 1, completed: 2 };

function closingStep(status, confirmation) {
  if (status === 'cancelled') return 'Cancelled';
  if (status === 'rejected') return 'Rejected';
  if (status === 'completed' && confirmation === 'disputed') return 'Disputed';
  return null;
}

function RequestTimeline({ status, confirmation = 'pending', compact = false }) {
  const closing = closingStep(status, confirmation);

  let reached = REACHED[status] ?? 0;
  if (status === 'completed' && confirmation === 'confirmed') reached = 3;

  // A cancelled or rejected request stops right after "Sent"; a dispute keeps
  // the completed steps because the work did happen.
  const steps = closing
    ? STEPS.slice(0, reached + 1)
    : STEPS;

  return (
    <ol className={`timeline${compact ? ' timeline-compact' : ''}`} aria-label="Request progress">
      {steps.map((step, index) => {
        const current = !closing && index === reached + 1;
        const state = index <= reached ? 'is-done' : current ? 'is-current' : 'is-todo';
        return (
          <li
            key={step.key}
            className={`timeline-step ${state}`}
            aria-current={current ? 'step' : undefined}
          >
            <span className="timeline-dot" aria-hidden="true">{index <= reached ? '✓' : index + 1}</span>
            <span className="timeline-label">{step.label}</span>
          </li>
        );
      })}

      {closing && (
        <li className="timeline-step is-failed" aria-current="step">
          <span className="timeline-dot" aria-hidden="true">×</span>
          <span className="timeline-label">{closing}</span>
        </li>
      )}
    </ol>
  );
}

export default RequestTimeline;
