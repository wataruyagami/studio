import Image from 'next/image';
import { cn } from '@/lib/utils';

export const AppLogo = (props: React.HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>
        <Image 
            src="/logo.webp"
            alt="App Logo"
            width={80}
            height={80}
            className="object-contain"
        />
    </div>
);
