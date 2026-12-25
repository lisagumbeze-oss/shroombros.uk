import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Eye,
  FileText,
  HelpCircle,
  Mail,
  MessageSquare,
  Monitor,
  Paperclip,
  Send,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import { formatUtcTimestamp } from './StatusBadge';
import { useToast } from './ToastProvider';
import {
  fetchAdminOrderCommunications,
  previewAdminOrderUpdate,
  sendAdminOrderUpdate,
  type AdminOrderItem,
  type AdminOrderStatus,
  type OrderCommunicationsResponse,
  type OrderUpdatePreviewResponse,
  type OrderUpdateType,
} from '../../services/adminClient';
import { formatGbp } from '../../shared/compliance';

const CARRIERS = [
  { name: 'Royal Mail', urlTemplate: 'https://www.royalmail.com/track-your-item#/tracking-results/{tracking}' },
  { name: 'DPD UK', urlTemplate: 'https://track.dpd.co.uk/parcels/{tracking}' },
  { name: 'DHL Express', urlTemplate: 'https://www.dhl.com/gb-en/home/tracking.html?tracking-id={tracking}' },
  { name: 'Evri', urlTemplate: 'https://www.evri.com/track-a-parcel/{tracking}' },
  { name: 'UPS', urlTemplate: 'https://www.ups.com/track?tracknum={tracking}' },
  { name: 'Other Carrier', urlTemplate: '' },
];

const UPDATE_CARDS: Array<{
  type: OrderUpdateType;
  title: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    type: 'payment',
    title: 'Payment Details',
    desc: 'Bank transfer / crypto wallet instructions, reminders, or payment received.',
    Icon: CreditCard,
  },
  {
    type: 'tracking',
    title: 'Tracking & Delivery',
    desc: 'Carrier, tracking number, tracking link, partial shipments, or delay notices.',
    Icon: Truck,
  },
  {
    type: 'message',
    title: 'Custom Message',
    desc: 'Stock updates, substitutions, apologies, or general branded customer updates.',
    Icon: MessageSquare,
  },
  {
    type: 'request',
    title: 'Request Information',
    desc: 'Ask the customer to confirm an address, phone number, or variant choice.',
    Icon: HelpCircle,
  },
];

interface OrderUpdateComposerModalProps {
  order: AdminOrderItem;
  canSend: boolean;
  onClose: () => void;
  onOrderUpdated: () => void;
}

export function OrderUpdateComposerModal({
  order,
  canSend,
  onClose,
  onOrderUpdated,
}: OrderUpdateComposerModalProps) {
  const { notify } = useToast();
  const [activeTab, setActiveTab] = useState<'compose' | 'timeline'>(canSend ? 'compose' : 'timeline');
  const [updateId] = useState(() => `upd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  // Step & type
  const [type, setType] = useState<OrderUpdateType>('payment');
  const [subtype, setSubtype] = useState('payment_instructions');
  const [subject, setSubject] = useState(`Payment details for your order ${order.orderReference}`);
  const [note, setNote] = useState('');
  const [copyToAdmin, setCopyToAdmin] = useState(false);
  const [attachReceiptPdf, setAttachReceiptPdf] = useState(false);
  const [linkedStatus, setLinkedStatus] = useState<AdminOrderStatus | ''>('');
  const [attachments, setAttachments] = useState<
    Array<{ name: string; contentType: string; base64: string; sizeBytes: number }>
  >([]);

  // Payment fields
  const [paymentMethodLabel, setPaymentMethodLabel] = useState(
    order.paymentMethod === 'crypto'
      ? 'Cryptocurrency (BTC / ETH / LTC / Monero)'
      : 'UK Bank Transfer (Faster Payments)'
  );
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [sortCodeOrIban, setSortCodeOrIban] = useState('');
  const [paymentReference, setPaymentReference] = useState(order.orderReference);
  const [paymentDueDate, setPaymentDueDate] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');

  // Tracking fields
  const [carrier, setCarrier] = useState('Royal Mail');
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber || '');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [shippedDate, setShippedDate] = useState(new Date().toISOString().slice(0, 10));
  const [estimatedDelivery, setEstimatedDelivery] = useState('1–3 business days');
  const [delayReason, setDelayReason] = useState('');
  const [shippedSkus, setShippedSkus] = useState<string[]>(() => order.items.map((i) => i.sku));

  // Custom message fields
  const [customHeadline, setCustomHeadline] = useState(`Update on your order ${order.orderReference}`);
  const [customBody, setCustomBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');

  // Request info fields
  const [requestTopic, setRequestTopic] = useState('Delivery Address Confirmation');
  const [requestQuestion, setRequestQuestion] = useState('');
  const [responseDeadline, setResponseDeadline] = useState('');

  // Preview & confirm state
  const [preview, setPreview] = useState<OrderUpdatePreviewResponse | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile' | 'text'>('desktop');
  const [previewing, setPreviewing] = useState(false);
  const [sending, setSending] = useState(false);
  const [paymentDetailsChecked, setPaymentDetailsChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Communications timeline
  const [comms, setComms] = useState<OrderCommunicationsResponse | null>(null);
  const [loadingComms, setLoadingComms] = useState(true);
  const [viewingHtml, setViewingHtml] = useState<{ subject: string; html: string } | null>(null);

  const loadComms = useCallback(async () => {
    setLoadingComms(true);
    try {
      const res = await fetchAdminOrderCommunications(order.id);
      setComms(res);
    } catch {
      // Non-fatal
    } finally {
      setLoadingComms(false);
    }
  }, [order.id]);

  useEffect(() => {
    void loadComms();
  }, [loadComms]);

  // Auto-update subject & default subtype when switching type
  const handleSelectType = (next: OrderUpdateType) => {
    setType(next);
    setPreview(null);
    setLinkedStatus('');
    setPaymentDetailsChecked(false);
    setError(null);
    if (next === 'payment') {
      setSubtype('payment_instructions');
      setSubject(`Payment details for your order ${order.orderReference}`);
    } else if (next === 'tracking') {
      setSubtype('shipped');
      setSubject(`Your order ${order.orderReference} has shipped: tracking inside`);
    } else if (next === 'message') {
      setSubtype('custom_message');
      setSubject(`An update on your order ${order.orderReference}`);
    } else {
      setSubtype('info_request');
      setSubject(`Action needed: please confirm your details for order ${order.orderReference}`);
    }
  };

  // Auto-build tracking URL when carrier or tracking number changes
  useEffect(() => {
    if (type !== 'tracking' || !trackingNumber.trim()) return;
    const match = CARRIERS.find((c) => c.name === carrier);
    if (match && match.urlTemplate) {
      setTrackingUrl(match.urlTemplate.replace('{tracking}', encodeURIComponent(trackingNumber.trim())));
    }
  }, [type, carrier, trackingNumber]);

  const suggestedStatusOption = useMemo<{ value: AdminOrderStatus; label: string } | null>(() => {
    if (type === 'tracking' && subtype === 'shipped' && order.status !== 'SHIPPED') {
      return { value: 'SHIPPED', label: 'Shipped' };
    }
    if (type === 'tracking' && subtype === 'delivered' && order.status !== 'DELIVERED') {
      return { value: 'DELIVERED', label: 'Delivered' };
    }
    if (type === 'payment' && subtype === 'payment_received' && order.status !== 'PAID') {
      return { value: 'PAID', label: 'Paid' };
    }
    return null;
  }, [type, subtype, order.status]);

  const handleFileAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setPreview(null);

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setError(`"${file.name}" exceeds the 5 MB per-file limit.`);
        continue;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setAttachments((prev) => [
        ...prev,
        { name: file.name, contentType: file.type || 'application/octet-stream', base64, sizeBytes: file.size },
      ]);
    }
    e.target.value = '';
  };

  const handlePreview = async () => {
    setPreviewing(true);
    setError(null);
    try {
      const structuredFields =
        type === 'payment'
          ? {
              paymentMethodLabel,
              bankName,
              accountName,
              accountNumber,
              sortCodeOrIban,
              paymentReference,
              paymentDueDate,
              paymentInstructions,
            }
          : type === 'tracking'
            ? {
                carrier,
                trackingNumber,
                trackingUrl,
                shippedDate,
                estimatedDelivery,
                shippedItemSkus: shippedSkus,
                delayReason,
              }
            : type === 'message'
              ? {
                  headline: customHeadline,
                  bodyHtml: customBody,
                  ctaLabel,
                  ctaUrl,
                }
              : {
                  requestTopic,
                  requestQuestion,
                  responseDeadline,
                };

      const res = await previewAdminOrderUpdate(order.id, {
        type,
        subtype,
        subject: subject.trim(),
        note: note.trim(),
        linkedStatusChange: linkedStatus || null,
        copyToAdmin,
        attachOrderReceiptPdf: attachReceiptPdf,
        attachments: attachments.map((a) => ({
          name: a.name,
          contentType: a.contentType,
          base64: a.base64,
        })),
        structuredFields,
      });
      setPreview(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to render email preview.');
    } finally {
      setPreviewing(false);
    }
  };

  const handleSend = async (sendTestToMe: boolean) => {
    if (!preview) return;
    if (type === 'payment' && !sendTestToMe && !paymentDetailsChecked) {
      setError('Please tick the confirmation box verifying the account details are correct.');
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await sendAdminOrderUpdate(order.id, {
        previewId: preview.previewId,
        updateId,
        paymentDetailsChecked,
        sendTestToMe,
      });
      notify({
        tone: res.update.status === 'FAILED' ? 'error' : 'success',
        title: sendTestToMe
          ? 'Test email dispatched to your admin inbox'
          : res.update.status === 'SENT'
            ? `Update emailed to ${order.customerEmail}`
            : `Update logged (${res.update.status})`,
        detail: res.update.lastError || `Order ${order.orderReference} · ${preview.subject}`,
      });
      await loadComms();
      if (!sendTestToMe) {
        onOrderUpdated();
        setPreview(null);
        setActiveTab('timeline');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send email.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-3 backdrop-blur-[1px] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Send update to customer for ${order.orderReference}`}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-charcoal/15 bg-paper shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/12 px-5 py-4">
          <div>
            <p className="font-mono text-xs font-bold text-forest">{order.orderReference}</p>
            <h3 className="font-display text-lg font-semibold text-charcoal">
              Customer Communications · {order.customerName}
            </h3>
            <p className="text-xs text-charcoal-muted">
              Locked recipient: <strong className="text-charcoal">{order.customerEmail}</strong> ·
              Total: <strong className="font-mono text-charcoal">{formatGbp(order.totalGbp)}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {canSend && (
              <div className="inline-flex rounded-lg border border-charcoal/15 bg-cream p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className={`rounded-md px-3 py-1.5 font-semibold ${
                    activeTab === 'compose' ? 'bg-forest text-white' : 'text-charcoal'
                  }`}
                >
                  Compose Update
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('timeline')}
                  className={`rounded-md px-3 py-1.5 font-semibold ${
                    activeTab === 'timeline' ? 'bg-forest text-white' : 'text-charcoal'
                  }`}
                >
                  Timeline ({(comms?.manualUpdates.length ?? 0) + (comms?.automaticEmails.length ?? 0)})
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-md p-1.5 text-charcoal-muted hover:bg-cream hover:text-charcoal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'compose' && canSend ? (
            preview ? (
              /* STEP 3 & 4: PREVIEW & CONFIRM */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/12 bg-cream/70 p-3.5 text-xs">
                  <div>
                    <p>
                      <strong>To:</strong> {preview.customerName} &lt;{preview.recipient}&gt;
                    </p>
                    <p className="mt-0.5">
                      <strong>Subject:</strong> {preview.subject}
                    </p>
                    {preview.attachments.length > 0 && (
                      <p className="mt-0.5 text-forest">
                        <strong>Attachments:</strong>{' '}
                        {preview.attachments.map((a) => a.name).join(', ')}
                      </p>
                    )}
                    {preview.linkedStatusChange && (
                      <p className="mt-0.5 font-semibold text-emerald-800">
                        Also updates order status to {preview.linkedStatusChange} (automatic status
                        email suppressed — single email only).
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-semibold ${
                        previewMode === 'desktop' ? 'bg-forest text-white' : 'bg-white text-charcoal'
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" /> Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-semibold ${
                        previewMode === 'mobile' ? 'bg-forest text-white' : 'bg-white text-charcoal'
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" /> Mobile
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('text')}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-semibold ${
                        previewMode === 'text' ? 'bg-forest text-white' : 'bg-white text-charcoal'
                      }`}
                    >
                      <FileText className="h-3.5 w-3.5" /> Plain Text
                    </button>
                  </div>
                </div>

                {preview.warnings.length > 0 && (
                  <div className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                    {preview.warnings.map((w) => (
                      <p key={w} className="flex items-start gap-2 font-medium">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <span>{w}</span>
                      </p>
                    ))}
                  </div>
                )}

                {previewMode === 'text' ? (
                  <pre className="max-h-[380px] overflow-auto rounded-lg border border-charcoal/15 bg-white p-4 font-mono text-xs whitespace-pre-wrap text-charcoal">
                    {preview.text}
                  </pre>
                ) : (
                  <div className="flex justify-center rounded-lg border border-charcoal/15 bg-slate-100 p-3">
                    <iframe
                      title="Branded email preview"
                      sandbox=""
                      srcDoc={preview.html}
                      className={`h-[400px] rounded border border-charcoal/15 bg-white transition-all ${
                        previewMode === 'mobile' ? 'w-[360px]' : 'w-full'
                      }`}
                    />
                  </div>
                )}

                {type === 'payment' && (
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-forest/30 bg-[#fdf3f9] p-3 text-xs font-semibold text-charcoal">
                    <input
                      type="checkbox"
                      checked={paymentDetailsChecked}
                      onChange={(e) => setPaymentDetailsChecked(e.target.checked)}
                      className="h-4 w-4 accent-forest"
                    />
                    <span>I have checked the payment / account details above are correct.</span>
                  </label>
                )}

                {error && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/12 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreview(null)}
                      className="min-h-[38px] rounded-md border border-charcoal/20 bg-cream px-4 text-xs font-semibold text-charcoal hover:bg-cream-surface"
                    >
                      Edit Fields
                    </button>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() => void handleSend(true)}
                      className="min-h-[38px] rounded-md border border-charcoal/20 bg-white px-4 text-xs font-semibold text-charcoal hover:border-forest hover:text-forest disabled:opacity-60"
                    >
                      Send Test to Me
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sending || (type === 'payment' && !paymentDetailsChecked)}
                    onClick={() => void handleSend(false)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-forest px-5 text-xs font-bold text-white hover:bg-forest-deep disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>
                      {sending
                        ? 'Sending...'
                        : `Confirm & Send to ${order.customerName} (${order.customerEmail})`}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* STEP 1 & 2: CHOOSE TYPE & FILL FIELDS */
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {UPDATE_CARDS.map((card) => {
                    const Icon = card.Icon;
                    const active = type === card.type;
                    return (
                      <button
                        key={card.type}
                        type="button"
                        onClick={() => handleSelectType(card.type)}
                        className={`rounded-lg border p-3 text-left transition-all ${
                          active
                            ? 'border-forest bg-[#fdf3f9] ring-1 ring-forest/30'
                            : 'border-charcoal/15 bg-cream/40 hover:border-forest/50'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-forest' : 'text-charcoal-muted'}`} />
                        <p className="mt-1.5 text-xs font-bold text-charcoal">{card.title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-charcoal-muted">
                          {card.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Subject */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="upd-subject" className="font-semibold text-charcoal">
                      Email Subject *
                    </label>
                    <span className="font-mono text-[11px] text-charcoal-muted">
                      {subject.length}/160
                    </span>
                  </div>
                  <input
                    id="upd-subject"
                    type="text"
                    maxLength={160}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-charcoal/20 bg-white px-3 text-sm text-charcoal"
                  />
                </div>

                {/* Type-specific fields */}
                {type === 'payment' && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-charcoal/12 bg-cream/40 p-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Update Subtype</label>
                      <select
                        value={subtype}
                        onChange={(e) => setSubtype(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      >
                        <option value="payment_instructions">Payment Instructions</option>
                        <option value="payment_reminder">Payment Reminder</option>
                        <option value="payment_received">Payment Received Confirmation</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Payment Method Label
                      </label>
                      <input
                        type="text"
                        value={paymentMethodLabel}
                        onChange={(e) => setPaymentMethodLabel(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Bank / Network Name</label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="e.g. Monzo / Barclays / Bitcoin (BTC)"
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Account Name / Wallet Label
                      </label>
                      <input
                        type="text"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Account Number / Wallet Address
                      </label>
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Sort Code / IBAN / Network
                      </label>
                      <input
                        type="text"
                        value={sortCodeOrIban}
                        onChange={(e) => setSortCodeOrIban(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Reference to Quote
                      </label>
                      <input
                        type="text"
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Due Date (Optional)</label>
                      <input
                        type="text"
                        value={paymentDueDate}
                        onChange={(e) => setPaymentDueDate(e.target.value)}
                        placeholder="e.g. Within 24 hours"
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-charcoal">
                        Additional Instructions
                      </label>
                      <textarea
                        rows={2}
                        value={paymentInstructions}
                        onChange={(e) => setPaymentInstructions(e.target.value)}
                        placeholder="Include any specific transfer notes..."
                        className="mt-1 w-full rounded-md border border-charcoal/20 bg-white p-2.5 text-xs"
                      />
                    </div>
                  </div>
                )}

                {type === 'tracking' && (
                  <div className="grid grid-cols-1 gap-3 rounded-lg border border-charcoal/12 bg-cream/40 p-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Tracking Subtype</label>
                      <select
                        value={subtype}
                        onChange={(e) => setSubtype(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      >
                        <option value="shipped">Order Shipped</option>
                        <option value="out_for_delivery">Out for Delivery</option>
                        <option value="delay_notice">Delivery Delay Notice</option>
                        <option value="delivered">Delivered Confirmation</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Carrier</label>
                      <select
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      >
                        {CARRIERS.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Tracking Number</label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="e.g. GB123456789RM"
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Tracking URL (HTTPS)
                      </label>
                      <input
                        type="url"
                        value={trackingUrl}
                        onChange={(e) => setTrackingUrl(e.target.value)}
                        placeholder="https://..."
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Shipped Date</label>
                      <input
                        type="date"
                        value={shippedDate}
                        onChange={(e) => setShippedDate(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Estimated Delivery Window
                      </label>
                      <input
                        type="text"
                        value={estimatedDelivery}
                        onChange={(e) => setEstimatedDelivery(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    {subtype === 'delay_notice' && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-charcoal">
                          Delay Reason &amp; Revised Estimate
                        </label>
                        <input
                          type="text"
                          value={delayReason}
                          onChange={(e) => setDelayReason(e.target.value)}
                          className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                        />
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold text-charcoal">
                        Items Included in This Shipment (uncheck for partial shipment)
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {order.items.map((item) => {
                          const checked = shippedSkus.includes(item.sku);
                          return (
                            <label
                              key={item.sku}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-charcoal/15 bg-white px-2.5 py-1 text-xs"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setShippedSkus((prev) =>
                                    e.target.checked
                                      ? [...prev, item.sku]
                                      : prev.filter((s) => s !== item.sku)
                                  )
                                }
                                className="accent-forest"
                              />
                              <span>
                                {item.quantity}× {item.name}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {type === 'message' && (
                  <div className="space-y-3 rounded-lg border border-charcoal/12 bg-cream/40 p-4">
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">Headline</label>
                      <input
                        type="text"
                        value={customHeadline}
                        onChange={(e) => setCustomHeadline(e.target.value)}
                        className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Message Body (plain text or basic HTML: &lt;p&gt;, &lt;strong&gt;, &lt;em&gt;, &lt;ul&gt;, &lt;li&gt;, HTTPS &lt;a&gt;)
                      </label>
                      <textarea
                        rows={4}
                        value={customBody}
                        onChange={(e) => setCustomBody(e.target.value)}
                        placeholder="Write your update to the customer..."
                        className="mt-1 w-full rounded-md border border-charcoal/20 bg-white p-2.5 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-charcoal">
                          Optional CTA Button Label
                        </label>
                        <input
                          type="text"
                          value={ctaLabel}
                          onChange={(e) => setCtaLabel(e.target.value)}
                          placeholder="e.g. Browse Replacements"
                          className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-charcoal">
                          Optional CTA URL (HTTPS)
                        </label>
                        <input
                          type="url"
                          value={ctaUrl}
                          onChange={(e) => setCtaUrl(e.target.value)}
                          placeholder="https://shroombros.uk/shop"
                          className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {type === 'request' && (
                  <div className="space-y-3 rounded-lg border border-charcoal/12 bg-cream/40 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-charcoal">
                          Information Needed
                        </label>
                        <select
                          value={requestTopic}
                          onChange={(e) => setRequestTopic(e.target.value)}
                          className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                        >
                          <option value="Delivery Address Confirmation">Delivery Address Confirmation</option>
                          <option value="Phone Number Confirmation">Phone Number Confirmation</option>
                          <option value="Variant / Substitution Choice">Variant / Substitution Choice</option>
                          <option value="Order Confirmation">Order Confirmation</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-charcoal">
                          Response Deadline (Optional)
                        </label>
                        <input
                          type="text"
                          value={responseDeadline}
                          onChange={(e) => setResponseDeadline(e.target.value)}
                          placeholder="e.g. Within 48 hours"
                          className="mt-1 min-h-[38px] w-full rounded-md border border-charcoal/20 bg-white px-2.5 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-charcoal">
                        Question for Customer *
                      </label>
                      <textarea
                        rows={3}
                        value={requestQuestion}
                        onChange={(e) => setRequestQuestion(e.target.value)}
                        placeholder="Please confirm your postcode / preferred substitute..."
                        className="mt-1 w-full rounded-md border border-charcoal/20 bg-white p-2.5 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Optional Personal Note */}
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="upd-note" className="font-semibold text-charcoal">
                      Optional Personal Note
                    </label>
                    <span className="font-mono text-[11px] text-charcoal-muted">
                      {note.length}/1000
                    </span>
                  </div>
                  <textarea
                    id="upd-note"
                    rows={2}
                    maxLength={1000}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Add a brief personal note (plain text)..."
                    className="mt-1 w-full rounded-md border border-charcoal/20 bg-white p-2.5 text-xs text-charcoal"
                  />
                </div>

                {/* Attachments + Linked Status + Admin Copy */}
                <div className="space-y-2.5 rounded-lg border border-charcoal/12 bg-cream/30 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-forest hover:underline">
                      <Paperclip className="h-3.5 w-3.5" />
                      <span>Attach PDF / PNG / JPG (max 5 MB)</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                        multiple
                        onChange={(e) => void handleFileAdd(e)}
                        className="sr-only"
                      />
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-charcoal">
                      <input
                        type="checkbox"
                        checked={attachReceiptPdf}
                        onChange={(e) => setAttachReceiptPdf(e.target.checked)}
                        className="accent-forest"
                      />
                      <span>Attach Order Receipt (PDF)</span>
                    </label>
                  </div>

                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {attachments.map((att, i) => (
                        <span
                          key={`${att.name}-${i}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-charcoal/15 bg-white px-2.5 py-0.5 text-[11px]"
                        >
                          {att.name} ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                          <button
                            type="button"
                            onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-red-600 hover:text-red-800"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-5 border-t border-charcoal/10 pt-2.5">
                    {suggestedStatusOption && (
                      <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-charcoal">
                        <input
                          type="checkbox"
                          checked={linkedStatus === suggestedStatusOption.value}
                          onChange={(e) =>
                            setLinkedStatus(e.target.checked ? suggestedStatusOption.value : '')
                          }
                          className="accent-forest"
                        />
                        <span>
                          Also update order status to <strong>{suggestedStatusOption.label}</strong>{' '}
                          (sends 1 email only)
                        </span>
                      </label>
                    )}

                    <label className="inline-flex cursor-pointer items-center gap-2 text-charcoal">
                      <input
                        type="checkbox"
                        checked={copyToAdmin}
                        onChange={(e) => setCopyToAdmin(e.target.checked)}
                        className="accent-forest"
                      />
                      <span>Send me a separate [Copy] email</span>
                    </label>
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2 border-t border-charcoal/12 pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[38px] rounded-md border border-charcoal/20 bg-cream px-4 text-xs font-semibold text-charcoal"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={previewing}
                    onClick={() => void handlePreview()}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-forest px-5 text-xs font-bold text-white hover:bg-forest-deep disabled:opacity-60"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{previewing ? 'Rendering Preview...' : 'Preview Branded Email'}</span>
                  </button>
                </div>
              </div>
            )
          ) : (
            /* CUSTOMER COMMUNICATIONS TIMELINE */
            <div className="space-y-4">
              {loadingComms ? (
                <p className="py-8 text-center text-xs text-charcoal-muted">
                  Loading order communications...
                </p>
              ) : !comms ||
                (comms.manualUpdates.length === 0 && comms.automaticEmails.length === 0) ? (
                <p className="py-8 text-center text-xs text-charcoal-muted">
                  No emails have been sent for this order yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {comms.manualUpdates.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-charcoal/12 bg-cream/40 p-3.5 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-bold text-forest uppercase">
                            {m.isTest ? 'TEST' : m.type}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              m.status === 'SENT'
                                ? 'bg-emerald-50 text-emerald-800'
                                : m.status === 'FAILED'
                                  ? 'bg-red-50 text-red-800'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {m.status}
                          </span>
                          {m.linkedStatusChange && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800">
                              Status → {m.linkedStatusChange}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-semibold text-charcoal">{m.subject}</p>
                        <p className="mt-0.5 text-[11px] text-charcoal-muted">
                          To: {m.recipient} · By: {m.adminEmail} · {formatUtcTimestamp(m.createdAt)}
                        </p>
                        {m.lastError && (
                          <p className="mt-1 text-[11px] text-red-700">{m.lastError}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setViewingHtml({ subject: m.subject, html: m.renderedHtml })}
                        className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-charcoal/20 bg-white px-2.5 text-[11px] font-semibold text-charcoal hover:border-forest hover:text-forest"
                      >
                        <Eye className="h-3.5 w-3.5" /> View Email
                      </button>
                    </div>
                  ))}

                  {comms.automaticEmails.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-charcoal/10 bg-white p-3.5 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-charcoal/8 px-2 py-0.5 text-[10px] font-bold text-charcoal uppercase">
                            Automatic
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 uppercase">
                            <CheckCircle2 className="h-3 w-3" /> {a.deliveryStatus}
                          </span>
                        </div>
                        <p className="mt-1 font-semibold text-charcoal">{a.subject}</p>
                        <p className="mt-0.5 text-[11px] text-charcoal-muted">
                          To: {a.recipient} · {formatUtcTimestamp(a.createdAt)}
                        </p>
                      </div>
                      <Mail className="h-4 w-4 text-charcoal-muted" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* View Sent Email Snapshot Sub-Modal */}
      {viewingHtml && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/65 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-charcoal/12 px-4 py-3">
              <p className="text-xs font-bold text-charcoal">{viewingHtml.subject}</p>
              <button
                type="button"
                onClick={() => setViewingHtml(null)}
                className="rounded p-1 text-charcoal-muted hover:text-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              title="Sent email snapshot"
              sandbox=""
              srcDoc={viewingHtml.html}
              className="h-[520px] w-full bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
