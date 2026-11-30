import Image from 'next/image';
import Link from 'next/link';

type SocialPlatform = 'x' | 'discord' | 'whatsapp' | 'instagram' | 'threads' | 'linkedin';

interface SocialIconProps {
  platform: SocialPlatform;
  href: string;
}

export function SocialIcon({ platform, href }: SocialIconProps) {
  return (
    <Link href={href} className="group relative block w-6 h-6" target="_blank" rel="noopener noreferrer">
      <Image 
        src={`/assets/${platform}-default.svg`} 
        alt={platform} 
        width={24} 
        height={24} 
        className="absolute inset-0 transition-opacity duration-200 group-hover:opacity-0"
      />
      <Image 
        src={`/assets/${platform}-active.svg`} 
        alt={platform} 
        width={24} 
        height={24} 
        className="absolute inset-0 transition-opacity duration-200 opacity-0 group-hover:opacity-100 invert dark:invert-0"
      />
    </Link>
  );
}

export function SocialLinks() {
  return (
    <div className="flex items-center gap-4">
      <SocialIcon platform="x" href="https://x.com/iamtegha_" />
      <SocialIcon platform="discord" href="https://discordapp.com/users/1336452089827688518" />
      <SocialIcon platform="whatsapp" href="https://wa.me/2349047776820" />
      <SocialIcon platform="instagram" href="https://www.instagram.com/iamtegha_?hvrq=MXI2Z3czcDlueW5sbQ==" />
      <SocialIcon platform="threads" href="https://www.instagram.com/iamtegha_?hvrq=MXI2Z3czcDlueW5sbQ==" />
      <SocialIcon platform="linkedin" href="https://www.linkedin.com/in/tegha-amenah-91b837337?utm_source=share_via&utm_content=profile&utm_medium=member_android" />
    </div>
  );
}
