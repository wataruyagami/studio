import { Search } from 'lucide-react';
import { AppLogo } from '@/components/icons';
import { Input } from '@/components/ui/input';
import { UserNav } from '@/components/user-nav';

export function Header() {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background/80 px-4 backdrop-blur-sm md:px-6">
      <div className="flex items-center gap-2">
        <AppLogo className="h-6 w-6 text-primary" />
        <h1 className="text-lg font-semibold font-headline text-foreground">
          Mastermind Report
        </h1>
      </div>
      <div className="flex flex-1 items-center justify-end gap-4">
        <form className="ml-auto flex-1 sm:flex-initial">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search reports..."
              className="pl-8 sm:w-[300px] md:w-[200px] lg:w-[300px] bg-card"
            />
          </div>
        </form>
        <UserNav />
      </div>
    </header>
  );
}
