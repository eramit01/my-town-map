import type { Metadata } from 'next';
import { DynamicCmsPageBody } from '@/shared/components/DynamicCmsPageBody';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How MyTownMap Private Realty collects, protects, and uses client information.',
};

export default function PrivacyPolicyPage() {
  return (
    <DynamicCmsPageBody
      slug="privacy-policy"
      eyebrow="Legal"
      defaultTitle="Privacy Policy"
      fallbackBody={
        <>
          <p>
            MyTownMap Private Realty respects your privacy and handles all personal contact details,
            property preferences, and site visit inquiries in strict confidence.
          </p>
          <h2 className="font-serif text-xl font-semibold text-navy">Information We Collect</h2>
          <p>
            When you register an account, submit an inquiry, or schedule a site visit, we collect
            your name, phone number, email address, and property search preferences solely to
            deliver personalized real estate advisory.
          </p>
          <h2 className="font-serif text-xl font-semibold text-navy">
            Data Security &amp; Non-Sharing
          </h2>
          <p>
            We never sell or rent your personal data to third-party telemarketers. Access to
            customer inquiries is strictly restricted via role-based access control to authorized
            advisors.
          </p>
        </>
      }
    />
  );
}
