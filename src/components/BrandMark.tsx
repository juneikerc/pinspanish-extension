interface BrandMarkProps {
  size?: number;
  title?: string;
}

export function BrandMark({ size = 36, title = "PinSpanish" }: BrandMarkProps) {
  return (
    <svg
      aria-label={title}
      className="brand-mark"
      height={size}
      role="img"
      viewBox="0 0 64 64"
      width={size}
    >
      <path
        d="M10 8h44a6 6 0 0 1 6 6v31a6 6 0 0 1-6 6H35L23 60v-9H10a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6Z"
        fill="#ff3434"
      />
      <path
        d="M20 41V21h6l12 12V21h6v20h-5.7L26 28.7V41h-6Zm7.5-24.4c1.2-3.4 3.3-5.1 6.2-5.1 2.1 0 3.5 1.1 5 1.1 1 0 1.8-.5 2.4-1.4l2.6 2.4c-1.2 2.6-3 3.9-5.4 3.9-2 0-3.4-1.1-4.9-1.1-1.2 0-2.1.6-2.8 1.7l-3.1-1.5Z"
        fill="#fff"
      />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span aria-label="PinSpanish" className="wordmark">
      <span>Pin</span>Spanish
    </span>
  );
}
