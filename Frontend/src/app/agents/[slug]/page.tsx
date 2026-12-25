import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AgentDetailView, FALLBACK_AGENTS, type Agent } from '@/features/agents';
import { FALLBACK_PROPERTIES, type Property } from '@/features/properties';
import { env } from '@/shared/config/env';

async function fetchAgent(slug: string): Promise<{ agent: Agent; properties: Property[] } | null> {
  try {
    const res = await fetch(`${env.apiUrl.replace(/\/$/, '')}/agents/slug/${encodeURIComponent(slug)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = (await res.json()) as {
        success: boolean;
        data?: { agent: Agent; properties: Property[] };
      };
      if (json.success && json.data) return json.data;
    }
  } catch {
    // fallback
  }

  const fallback = FALLBACK_AGENTS.find((a) => a.slug === slug);
  if (!fallback) return null;
  const props = FALLBACK_PROPERTIES.filter((p) => p.agent?.slug === slug);
  return { agent: fallback, properties: props };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchAgent(slug);
  if (!data) return { title: 'Advisor Not Found' };
  return {
    title: `${data.agent.name} — ${data.agent.title}`,
    description: data.agent.bio || `Connect with ${data.agent.name} at MyTownMap Private Realty.`,
  };
}

export default async function AgentDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchAgent(slug);
  if (!data) notFound();
  return (
    <main>
      <AgentDetailView agent={data.agent} properties={data.properties} />
    </main>
  );
}
