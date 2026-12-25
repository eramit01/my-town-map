import type { Metadata } from 'next';
import { AccountView } from '@/features/auth';

export const metadata: Metadata = {
  title: 'My Account',
  description: 'Manage your MyTownMap profile and submitted property inquiries.',
};

export default function AccountPage() {
  return (
    <main className="px-4 py-12 sm:px-6 sm:py-16">
      <AccountView />
    </main>
  );
}
