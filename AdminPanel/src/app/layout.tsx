import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AdminAuthProvider } from '@/features/auth';
import { AdminShell } from '@/shared/components/AdminShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'MyTownMap — Admin Console',
  description: 'Secure real estate management console for properties, leads, agents, and CMS.',
};

export default function AdminRootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <AdminAuthProvider>
          <AdminShell>{children}</AdminShell>
        </AdminAuthProvider>
      </body>
    </html>
  );
}
