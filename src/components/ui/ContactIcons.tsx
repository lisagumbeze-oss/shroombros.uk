import React from 'react';
import {
  buildContactHref,
  CONTACT_CHANNELS_CONFIG,
  getEnabledChannels,
  trackContactClick,
  type ContactChannel,
  type ContactLinkParams,
  type ContactLocation,
} from '../../shared/contactChannels';
import { TelegramIcon, WhatsAppIcon } from './WhatsAppIcon';

interface ChannelStyle {
  bg: string;
  hoverBg: string;
  border: string;
  text: string;
  label: string;
  buttonLabel: string;
}

function getChannelVisuals(channel: ContactChannel): ChannelStyle {
  const style = CONTACT_CHANNELS_CONFIG.iconStyle;
  if (channel === 'whatsapp') {
    if (style === 'mono') {
      return {
        bg: 'bg-[#24272d]',
        hoverBg: 'hover:bg-[#111317]',
        border: 'border-[#24272d]',
        text: 'text-white',
        label: 'WhatsApp',
        buttonLabel: 'Chat on WhatsApp',
      };
    }
    if (style === 'themed') {
      return {
        bg: 'bg-forest',
        hoverBg: 'hover:bg-forest-deep',
        border: 'border-forest',
        text: 'text-white',
        label: 'WhatsApp',
        buttonLabel: 'Chat on WhatsApp',
      };
    }
    return {
      bg: 'bg-[#25D366]',
      hoverBg: 'hover:bg-[#1ebe5d]',
      border: 'border-[#25D366]',
      text: 'text-white',
      label: 'WhatsApp',
      buttonLabel: 'Chat on WhatsApp',
    };
  }

  if (style === 'mono') {
    return {
      bg: 'bg-[#24272d]',
      hoverBg: 'hover:bg-[#111317]',
      border: 'border-[#24272d]',
      text: 'text-white',
      label: 'Telegram',
      buttonLabel: 'Message on Telegram',
    };
  }
  if (style === 'themed') {
    return {
      bg: 'bg-forest',
      hoverBg: 'hover:bg-forest-deep',
      border: 'border-forest',
      text: 'text-white',
      label: 'Telegram',
      buttonLabel: 'Message on Telegram',
    };
  }
  return {
    bg: 'bg-[#229ED9]',
    hoverBg: 'hover:bg-[#1b86ba]',
    border: 'border-[#229ED9]',
    text: 'text-white',
    label: 'Telegram',
    buttonLabel: 'Message on Telegram',
  };
}

export function getAccessibleChannelLabel(
  channel: ContactChannel,
  productName?: string
): string {
  if (productName) {
    return channel === 'whatsapp'
      ? `Chat on WhatsApp about ${productName}`
      : `Message us on Telegram about ${productName}`;
  }
  return channel === 'whatsapp' ? 'Chat on WhatsApp' : 'Message us on Telegram';
}

export function ChannelGlyph({
  channel,
  className = 'h-4 w-4',
}: {
  channel: ContactChannel;
  className?: string;
}) {
  return channel === 'whatsapp' ? (
    <WhatsAppIcon className={className} />
  ) : (
    <TelegramIcon className={className} />
  );
}

interface ContactIconRowProps {
  params: ContactLinkParams;
  location: ContactLocation;
  productName?: string;
  productId?: string;
  category?: string;
  pageType?: string;
  /** Visual presentation mode */
  variant?: 'card' | 'product-page' | 'buttons' | 'compact-buttons';
  caption?: string;
  whatsappLabel?: string;
  telegramLabel?: string;
  className?: string;
}

export function ContactIconRow({
  params,
  location,
  productName,
  productId,
  category,
  pageType,
  variant = 'buttons',
  caption,
  whatsappLabel,
  telegramLabel,
  className = '',
}: ContactIconRowProps) {
  const channels = getEnabledChannels();
  if (channels.length === 0) return null;

  const handleClick = (channel: ContactChannel) => {
    trackContactClick(channel, location, {
      productId,
      category,
      pageType,
    });
  };

  if (variant === 'card') {
    // Reserved slot (44px min touch area) directly under each product card
    return (
      <div
        className={`flex min-h-[44px] items-center gap-1.5 ${className}`}
        aria-label={productName ? `Ask about ${productName}` : 'Ask about this product'}
      >
        {channels.map((channel) => {
          const vis = getChannelVisuals(channel);
          const aria = getAccessibleChannelLabel(channel, productName);
          const href = buildContactHref(channel, { ...params, loc: location });
          return (
            <a
              key={channel}
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={aria}
              title={aria}
              onClick={() => handleClick(channel)}
              className="group/ch inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
            >
              <span
                className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${vis.bg} ${vis.hoverBg} ${vis.text} shadow-2xs transition-transform duration-150 group-hover/ch:-translate-y-0.5`}
              >
                <ChannelGlyph channel={channel} className="h-[18px] w-[18px]" />
              </span>
            </a>
          );
        })}
      </div>
    );
  }

  if (variant === 'product-page') {
    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eaeaec] bg-[#f8f7fa] px-4 py-2.5 ${className}`}
      >
        <span className="text-xs font-semibold text-charcoal-muted">
          {caption ?? 'Ask about this product'}
        </span>
        <div className="flex items-center gap-2">
          {channels.map((channel) => {
            const vis = getChannelVisuals(channel);
            const aria = getAccessibleChannelLabel(channel, productName);
            const href = buildContactHref(channel, { ...params, loc: location });
            return (
              <a
                key={channel}
                href={href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={aria}
                title={aria}
                onClick={() => handleClick(channel)}
                className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${vis.bg} ${vis.hoverBg} ${vis.text} shadow-xs transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest`}
              >
                <ChannelGlyph channel={channel} className="h-5 w-5" />
              </a>
            );
          })}
        </div>
      </div>
    );
  }

  const isCompact = variant === 'compact-buttons';

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {channels.map((channel) => {
        const vis = getChannelVisuals(channel);
        const aria = getAccessibleChannelLabel(channel, productName);
        const href = buildContactHref(channel, { ...params, loc: location });
        const textLabel =
          channel === 'whatsapp'
            ? whatsappLabel ?? vis.buttonLabel
            : telegramLabel ?? vis.buttonLabel;
        return (
          <a
            key={channel}
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label={aria}
            title={aria}
            onClick={() => handleClick(channel)}
            className={`inline-flex items-center justify-center gap-2 rounded-xl ${vis.bg} ${vis.hoverBg} ${vis.text} shadow-xs transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              isCompact
                ? 'min-h-[44px] px-3.5 text-xs font-bold'
                : 'min-h-[44px] px-5 text-sm font-bold'
            }`}
          >
            <ChannelGlyph channel={channel} className="h-4 w-4 shrink-0" />
            <span>{textLabel}</span>
          </a>
        );
      })}
    </div>
  );
}
