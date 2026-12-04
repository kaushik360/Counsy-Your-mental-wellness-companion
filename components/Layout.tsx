import React from 'react';
import AppNav from './BottomNav';

type LayoutWidth = 'narrow' | 'default' | 'wide' | 'full';

interface LayoutProps {
  children: React.ReactNode;
  className?: string;
  /** Show the app navigation: a sidebar on desktop and a bottom bar on mobile. */
  withNav?: boolean;
  /** Set false to hide the mobile bottom bar (e.g. the chat screen has its own input there). */
  mobileNav?: boolean;
  /** Max width of the page content. "full" leaves layout entirely to the page. */
  width?: LayoutWidth;
  /** @deprecated kept for older callers; has no effect. */
  fullHeight?: boolean;
}

const WIDTHS: Record<LayoutWidth, string> = {
  narrow: 'max-w-2xl',
  default: 'max-w-5xl',
  wide: 'max-w-6xl',
  full: '',
};

const Layout: React.FC<LayoutProps> = ({
  children,
  className = '',
  withNav = false,
  mobileNav = true,
  width = 'default',
}) => {
  const showBottomBar = withNav && mobileNav;

  return (
    <div className="app-bg min-h-screen w-full overflow-x-hidden text-gray-900 dark:text-gray-100 transition-colors duration-300">
      {withNav && <AppNav showMobileBar={mobileNav} />}
      <main
        className={[
          'relative flex min-h-screen flex-col',
          withNav ? 'lg:pl-72' : '',
          showBottomBar ? 'pb-24 lg:pb-0' : '',
        ].join(' ')}
      >
        <div className={`relative mx-auto flex w-full flex-1 flex-col ${WIDTHS[width]} ${className}`}>
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
