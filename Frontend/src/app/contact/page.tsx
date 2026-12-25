import type { Metadata } from 'next';
import { ContactView } from '@/features/contact/components/ContactView';

export const metadata: Metadata = {
  title: 'Contact Us & Schedule a Site Visit',
  description:
    'Connect with MyTownMap Private Realty advisors in Mumbai to schedule property visits or request curated shortlists.',
};

export default function ContactPage() {
  return (
    <main>
      <ContactView />
    </main>
  );
}
