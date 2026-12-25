import type { Metadata } from 'next';
import { RegisterForm } from '@/features/auth';

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Create your MyTownMap account for personalized property discovery and advisor support.',
};

export default function RegisterPage() {
  return (
    <main className="px-4 py-14 sm:px-6 sm:py-20">
      <RegisterForm />
    </main>
  );
}
