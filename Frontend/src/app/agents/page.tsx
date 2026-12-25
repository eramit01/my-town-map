import type { Metadata } from 'next';
import { AgentsGrid } from '@/features/agents';

export const metadata: Metadata = {
  title: 'Our Real Estate Advisors',
  description:
    'Connect with RERA-registered MyTownMap luxury residential and commercial real estate advisors.',
};

export default function AgentsPage() {
  return (
    <main>
      <AgentsGrid />
    </main>
  );
}
