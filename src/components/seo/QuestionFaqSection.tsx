import React, { useEffect, useMemo } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { getPageQuestionPlan } from '../../generated/questionPlan';
import { setDynamicJsonLd } from '../../lib/seo';

interface QuestionFaqSectionProps {
  currentPath: string;
  headingOverride?: string;
  variables?: Record<string, string>;
  compact?: boolean;
}

function interpolate(text: string, variables?: Record<string, string>): string {
  if (!variables) return text;
  let out = text;
  for (const [key, val] of Object.entries(variables)) {
    out = out.replace(new RegExp(`\\{${key}\\}`, 'g'), val);
  }
  return out;
}

export function QuestionFaqSection({
  currentPath,
  headingOverride,
  variables,
  compact = false,
}: QuestionFaqSectionProps) {
  const plan = getPageQuestionPlan(currentPath);

  const items = useMemo(() => {
    if (!plan) return [];
    return plan.questions.map((q) => ({
      id: q.id,
      question: interpolate(q.question, variables),
      answer: interpolate(q.answer, variables),
    }));
  }, [plan, variables]);

  useEffect(() => {
    if (items.length === 0) return;
    setDynamicJsonLd('faq', {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
    return () => setDynamicJsonLd('faq', null);
  }, [items]);

  if (!plan || items.length === 0) return null;

  const heading = headingOverride || plan.heading;

  return (
    <section
      data-qa-auto="1"
      aria-label={heading}
      className={
        compact
          ? 'mt-10 rounded-2xl border border-[#eaeaec] bg-white p-6 shadow-xs sm:p-8'
          : 'border-t border-[#eaeaec] bg-white'
      }
    >
      <div className={compact ? '' : 'mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8'}>
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-forest uppercase">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Questions &amp; Answers</span>
        </div>
        <h2 className="mt-2 font-display text-2xl font-normal text-[#191919] sm:text-3xl">
          {heading}
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((item, idx) => (
            <details
              key={item.id}
              open={idx < 2}
              className="group rounded-xl border border-[#eaeaec] bg-[#faf9fb] p-4 transition-colors open:border-forest/35 open:bg-white sm:p-5"
            >
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-left font-semibold text-[#191919] select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest [&::-webkit-details-marker]:hidden">
                <span className="text-sm leading-snug sm:text-[15px]">{item.question}</span>
                <ChevronDown
                  className="mt-0.5 h-4 w-4 shrink-0 text-forest transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-xs leading-relaxed text-charcoal-muted sm:text-sm">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
