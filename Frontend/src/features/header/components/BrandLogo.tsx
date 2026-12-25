import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/shared/lib/cn';

interface BrandLogoProps {
  className?: string;
  inverted?: boolean;
  onClick?: () => void;
}

export function BrandLogo({ className, inverted = false, onClick }: BrandLogoProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={cn(
        'group inline-flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold',
        inverted && 'rounded-xl bg-white px-3.5 py-2 shadow-sm',
        className,
      )}
      aria-label="MyTownMap Home"
    >
      <Image
        src="/images/Logo/my_town_map_logo.avif"
        alt="MyTownMap — Find the perfect home in your town"
        width={210}
        height={44}
        priority
        unoptimized
        className={cn(
          'w-auto object-contain transition-opacity duration-200 group-hover:opacity-95',
          inverted ? 'h-9 sm:h-10' : 'h-10 sm:h-11',
        )}
      />
    </Link>
  );
}
