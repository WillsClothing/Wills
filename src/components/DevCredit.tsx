const LINKEDIN = 'https://www.linkedin.com/in/hasan-nawas';
const PHONE = '+94777077470';
const PHONE_LABEL = '+94 77 707 7470';
const NAME = 'Hasan Nawas';

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h3.96V21H3V9.75zm6.5 0h3.8v1.54h.05c.53-1 1.82-2.05 3.75-2.05 4 0 4.74 2.64 4.74 6.07V21h-3.96v-5.03c0-1.2-.02-2.74-1.67-2.74-1.67 0-1.93 1.3-1.93 2.65V21H9.5V9.75z" />
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 4h3.2l1.6 4-2 1.3a11 11 0 0 0 5 5l1.3-2 4 1.6V17a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z" />
  </svg>
);

const links = (
  <>
    <a href={LINKEDIN} target="_blank" rel="noreferrer" aria-label={`${NAME} on LinkedIn`} title="LinkedIn">
      <LinkedInIcon />
    </a>
    <a href={`tel:${PHONE}`} aria-label={`Call ${NAME} on ${PHONE_LABEL}`} title={PHONE_LABEL}>
      <PhoneIcon />
    </a>
  </>
);

/** A small "built by" badge under the footer, for people who want a similar app. */
export default function DevCredit() {
  return (
    <div className="dev-credit dc-pill">
      <span className="dc-pill-body">
        <span className="dc-code" aria-hidden="true">&lt;/&gt;</span>
        Built by <b>{NAME}</b>
        <span className="dc-sep" aria-hidden="true" />
        <span className="dc-icons">{links}</span>
      </span>
    </div>
  );
}
