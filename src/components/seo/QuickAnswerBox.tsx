import React, { useEffect, useMemo } from 'react';
import { getQuickAnswerForPath } from '../../generated/quickAnswers';
import { setMergedFaqEntries } from '../../lib/seo';
import { SmartLink } from './InternalLinkMesh';

interface QuickAnswerBoxProps {
  currentPath: string;
  variables?: Record<string, string>;
  inline?: boolean;
}

function interpolate(text: string, variables?: Record<string, string>): string {
  if (!variables) return text;
  let out = text;
  for (const [key, val] of Object.entries(variables)) {
    out = out.replace(new RegExp(`\\{${key}\\}`, 'g'), val);
  }
  return out;
}

function renderAnswerWithLink(
  answer: string,
  linkText?: string,
  linkHref?: string
): React.ReactNode {
  if (!linkText || !linkHref) return answer;
  const idx = answer.toLowerCase().indexOf(linkText.toLowerCase());
  if (idx === -1) return answer;

  const before = answer.slice(0, idx);
  const matched = answer.slice(idx, idx + linkText.length);
  const after = answer.slice(idx + linkText.length);

  return (
    <>
      {before}
      <SmartLink
        to={linkHref}
        className="font-semibold text-forest underline decoration-forest/40 underline-offset-2 transition-colors hover:text-forest-deep"
      >
        {matched}
      </SmartLink>
      {after}
    </>
  );
}

export function QuickAnswerBox({
  currentPath,
  variables,
  inline = false,
}: QuickAnswerBoxProps) {
  const data = getQuickAnswerForPath(currentPath);

  const resolved = useMemo(() => {
    if (!data) return null;
    return {
      question: interpolate(data.question, variables),
      answer: interpolate(data.answer, variables),
      linkText: data.linkText,
      linkHref: data.linkHref,
    };
  }, [data, variables]);

  useEffect(() => {
    if (!resolved) {
      setMergedFaqEntries('quick-answer', []);
      return;
    }
    setMergedFaqEntries('quick-answer', [
      { question: resolved.question, answer: resolved.answer },
    ]);
    return () => setMergedFaqEntries('quick-answer', []);
  }, [resolved]);

  if (!resolved) return null;

  const headingId = `qa-${currentPath.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'}`;

  const box = (
    <section
      data-qa-auto="1"
      aria-labelledby={headingId}
      className="quick-answer rounded-xl border border-[#eaeaec] border-l-4 border-l-forest bg-[#fdf3f9]/65 px-5 py-4 sm:px-6 sm:py-5"
    >
      <h2
        id={headingId}
        className="font-display text-base leading-snug font-semibold text-[#191919] sm:text-lg"
      >
        <span className="text-forest">Quick answer:</span> {resolved.question}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#2d3037] sm:text-[15px]">
        {renderAnswerWithLink(resolved.answer, resolved.linkText, resolved.linkHref)}
      </p>
    </section>
  );

  if (inline) {
    return <div className="my-6">{box}</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
      {box}
    </div>
  );
}
