import Image from 'next/image';
import Link from 'next/link';

export function CaseStudyLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Open case study"
      className="group flex items-center justify-center w-[18px] h-[18px] flex-shrink-0 transition-colors"
    >
      <Image
        src="/assets/cs-arrow.svg"
        alt="Open case study"
        width={10}
        height={10}
        className="transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
      />
    </Link>
  );
}
