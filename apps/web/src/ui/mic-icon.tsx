/** The logo mark: a microphone, in the current text colour. Decorative. */
export const MicIcon = ({ className }: { className: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
    <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
    <path
      d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21M8.5 21h7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);
