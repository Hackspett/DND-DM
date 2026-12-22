export default function WizardMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg className="wizard-mark" viewBox="0 0 32 32" fill="none">
        <path
          d="M4 27c2.2-3.8 5.7-6.1 12-6.1S25.8 23.2 28 27H4Z"
          fill="currentColor"
          opacity=".18"
        />
        <path
          d="M9 17.5 15.8 3l7.2 14.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="m11.5 16.5-1.2 9.2h11.4l-1.2-9.2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="15.8" cy="18.5" r=".9" fill="currentColor" />
        <path
          d="m16 20.2-2.1 5.4h4.2L16 20.2Z"
          fill="currentColor"
          opacity=".9"
        />
        <path
          d="M24 6.5v5M21.5 9h5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
