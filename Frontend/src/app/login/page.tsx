import type { Metadata } from 'next';
import { LoginForm } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your MyTownMap account to manage inquiries and scheduled property visits.',
};

export default function LoginPage() {
  return (
    <main className="px-4 py-14 sm:px-6 sm:py-20">
      <LoginForm />
    </main>
  );
}
