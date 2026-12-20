import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/WhatsAppIcon';
import { SITE_CONFIG } from '../services/config';
import { submitContactPlaceholder } from '../services/catalogueClient';

const TOPICS = [
  'Order & Tracking Support',
  'Merchandise & Sizing',
  'Minimum Order & Payment Enquiry',
  'Compliance & Governance',
] as const;

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(TOPICS[0]);
  const [message, setMessage] = useState('');
  const [submitState, setSubmitState] = useState<{
    status: 'idle' | 'submitting' | 'success' | 'error';
    feedback?: string;
  }>({ status: 'idle' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitState({ status: 'submitting' });
    try {
      const res = await submitContactPlaceholder({ name, email, topic, message });
      if (res.accepted) {
        setSubmitState({
          status: 'success',
          feedback: res.message,
        });
        setName('');
        setEmail('');
        setMessage('');
      } else {
        setSubmitState({
          status: 'error',
          feedback: res.errors?.join(' ') ?? 'Please check your input fields.',
        });
      }
    } catch {
      setSubmitState({
        status: 'error',
        feedback: 'Unable to reach server validation endpoint.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold tracking-wider text-forest uppercase">Contact Us</p>
          <h1 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#191919] sm:text-4xl">
            Have any Questions?
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-charcoal-muted sm:text-base">
            Our Shroom Bros UK experts are here to assist you with your orders, merchandise
            enquiries, and knowledgeable guidance.
          </p>

          <div className="light-card mt-8 space-y-5 rounded-xl p-6">
            <div>
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#191919]">
                <Mail className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>Customer Support Email</span>
              </div>
              <p className="mt-1.5 text-sm">
                <a
                  href={`mailto:${SITE_CONFIG.supportEmail}`}
                  className="font-bold text-forest underline underline-offset-4"
                >
                  {SITE_CONFIG.supportEmail}
                </a>
              </p>
            </div>

            <div className="border-t border-[#eaeaec] pt-4">
              <div className="flex items-center gap-2.5 text-sm font-bold text-[#191919]">
                <Clock className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>Support Hours</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-charcoal-muted">
                9:00 am to 5:00 pm, Monday to Saturday
                <br />
                Operating Region: United Kingdom · Currency: GBP (£) · Minimum Order: £
                {SITE_CONFIG.minimumOrderGbp}
              </p>
            </div>

            <div className="border-t border-[#eaeaec] pt-4">
              <a
                href={SITE_CONFIG.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="inline-flex items-center gap-2 rounded-md border border-[#25D366]/50 bg-[#f8fdf9] px-4 py-2 text-sm font-bold text-[#128C7E] transition-colors hover:border-[#25D366]"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="light-card rounded-xl p-6 sm:p-8">
            <h2 className="font-display text-xl font-normal text-[#191919]">Send a Message</h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Our team responds promptly during UK support hours.
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-bold text-charcoal">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Taylor"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-bold text-charcoal">
                  Your Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.co.uk"
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-bold text-charcoal">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-md border border-[#d6d6dc] bg-white px-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                >
                  {TOPICS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-bold text-charcoal">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our team help?"
                  className="mt-1.5 w-full rounded-md border border-[#d6d6dc] bg-white p-3.5 text-sm text-charcoal focus:border-forest focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitState.status === 'submitting'}
                className="min-h-[44px] rounded-md bg-forest px-6 text-sm font-bold text-white transition-colors hover:bg-forest-deep disabled:opacity-60"
              >
                {submitState.status === 'submitting' ? 'Sending...' : 'Send a Message'}
              </button>

              {submitState.status === 'success' && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitState.feedback}</span>
                </div>
              )}

              {submitState.status === 'error' && (
                <div
                  role="alert"
                  className="rounded-md border border-red-300 bg-red-50 p-3.5 text-xs text-red-800"
                >
                  {submitState.feedback}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
