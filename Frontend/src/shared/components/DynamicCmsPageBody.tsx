'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from '../lib/apiClient';

interface CmsPagePayload {
  slug: string;
  title: string;
  content: string;
}

interface DynamicCmsPageBodyProps {
  slug: string;
  eyebrow: string;
  defaultTitle: string;
  fallbackBody: ReactNode;
}

export function DynamicCmsPageBody({
  slug,
  eyebrow,
  defaultTitle,
  fallbackBody,
}: DynamicCmsPageBodyProps) {
  const [cmsPage, setCmsPage] = useState<CmsPagePayload | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<CmsPagePayload | null>(`/cms/pages/${slug}`, {
      method: 'GET',
      signal: controller.signal,
    })
      .then((data) => {
        if (data && data.content?.trim()) {
          setCmsPage(data);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [slug]);

  const paragraphs = cmsPage?.content
    ? cmsPage.content
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
        {cmsPage?.title || defaultTitle}
      </h1>
      <div className="mt-8 space-y-5 rounded-xl border border-hairline bg-surface p-7 text-sm leading-relaxed text-charcoal/90 sm:p-9">
        {paragraphs.length > 0
          ? paragraphs.map((para, idx) => <p key={idx}>{para}</p>)
          : fallbackBody}
      </div>
    </main>
  );
}
