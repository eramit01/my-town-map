'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '../lib/apiClient';

interface DynamicCmsIntroProps {
  slug: string;
  eyebrow: string;
  defaultTitle: string;
  defaultBody: string;
}

export function DynamicCmsIntro({
  slug,
  eyebrow,
  defaultTitle,
  defaultBody,
}: DynamicCmsIntroProps) {
  const [page, setPage] = useState<{ title: string; content: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<{ title: string; content: string } | null>(`/cms/pages/${slug}`, {
      method: 'GET',
      signal: controller.signal,
    })
      .then((data) => {
        if (data && data.title?.trim()) setPage(data);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [slug]);

  return (
    <section className="max-w-3xl border-b border-hairline pb-10">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-navy sm:text-5xl">
        {page?.title || defaultTitle}
      </h1>
      <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-charcoal/85">
        {page?.content || defaultBody}
      </p>
    </section>
  );
}
