import type { Metadata } from 'next';
import { DynamicCmsPageBody } from '@/shared/components/DynamicCmsPageBody';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms of service governing the use of the MyTownMap real estate platform.',
};

export default function TermsPage() {
  return (
    <DynamicCmsPageBody
      slug="terms-and-conditions"
      eyebrow="Legal"
      defaultTitle="Terms & Conditions"
      fallbackBody={
        <>
          <p>
            By accessing MyTownMap, you agree to use our property discovery, inquiry, and advisory
            services responsibly and in accordance with applicable Indian real estate regulations.
          </p>
          <h2 className="font-serif text-xl font-semibold text-navy">Listing Accuracy</h2>
          <p>
            While our verification team audits carpet areas, pricing, and RERA documentation prior
            to publication, property availability and commercial terms remain subject to final
            agreement between buyer, seller, or developer.
          </p>
          <h2 className="font-serif text-xl font-semibold text-navy">Intellectual Property</h2>
          <p>
            All photography, architectural descriptions, brand marks, and editorial market reports
            are the property of MyTownMap Private Realty.
          </p>
        </>
      }
    />
  );
}
