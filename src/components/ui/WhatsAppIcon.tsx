import React from 'react';

interface WhatsAppIconProps {
  className?: string;
}

export function WhatsAppIcon({ className = 'h-4 w-4' }: WhatsAppIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <path d="M9.5 9.5c.3 1.8 2.2 3.7 4 4l1.2-.8c.3-.2.7-.1.9.1l1 1c.2.2.2.6 0 .9-.7.8-1.9 1.1-3 .8-2.8-.7-5.3-3.2-6-6-.3-1.1 0-2.3.8-3 .3-.2.7-.2.9 0l1 1c.2.2.3.6.1.9l-.9 1.1z" />
    </svg>
  );
}
