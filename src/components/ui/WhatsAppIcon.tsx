import React from 'react';

interface IconProps {
  className?: string;
}

export function WhatsAppIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <use href="#icon-whatsapp" />
    </svg>
  );
}

export function TelegramIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <use href="#icon-telegram" />
    </svg>
  );
}
