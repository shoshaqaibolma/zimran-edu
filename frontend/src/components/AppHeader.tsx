import { Link, NavLink } from 'react-router';
import logo from '@/assets/logo.svg';

import { NavigationMenu, NavigationMenuItem, NavigationMenuList } from '@/components/ui/navigation-menu';
import { cn } from '@/lib/utils';

type AppHeaderProps = {
  theme?: 'light' | 'dark';
};

const navigationItems = [
  { label: 'Home', to: '/' },
  { label: 'Dashboard', to: '/dashboard' },
];

function AppHeader({ theme = 'light' }: AppHeaderProps) {
  const isDark = theme === 'dark';

  return (
    <header className="fixed inset-x-0 top-0 z-20 px-6 py-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full border px-3 py-2 shadow-lg backdrop-blur-xl sm:px-4">
        <Link to="/">
          <img src={logo} alt="Zhebe logo" className="py-1 h-12 w-auto drop-shadow-[0_18px_40px_rgba(2,6,23,0.95)] " />
          
        </Link>

        <NavigationMenu viewport={false} className="max-w-full justify-end">
          <NavigationMenuList className="flex-wrap justify-end gap-1">
            {navigationItems.map(item => (
              <NavigationMenuItem key={item.to}>
                <NavLink
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium transition-colors',
                      isDark
                        ? 'text-white/80 hover:bg-white/10 hover:text-white'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      isActive &&
                        (isDark
                          ? 'bg-white/16 text-white ring-1 ring-white/20'
                          : 'bg-foreground text-background shadow-sm'),
                    )
                  }
                >
                  {item.label}
                </NavLink>
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>
      </div>
    </header>
  );
}

export { AppHeader };
