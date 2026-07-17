import Image from 'next/image';
import { cn } from '@/lib/utils';
import logoImg from '../../public/logo.png';

export const AppLogo = (props: React.HTMLAttributes<HTMLDivElement>) => (
    <div {...props}>
        <Image
            src={logoImg}
            alt="App Logo"
            className="object-contain w-full h-full"
        />
    </div>
);
