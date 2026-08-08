import { User } from './types';

/**
 * Returns normalized role, subRole, and unit strings (trimmed and lowercased).
 */
export function getNormalizedUserInfo(user?: Partial<User> | null) {
  const role = (user?.role || '').trim().toLowerCase();
  const subRole = (user?.subRole || '').trim().toLowerCase();
  const unit = (user?.unit || '').trim().toLowerCase();
  return { role, subRole, unit };
}

/**
 * Determines the default home route when a user logs in or lands on public pages.
 * - Staf & Lapangan -> /staf
 * - Kanit Non-Tipidter -> /laporan-polisi
 * - Admin, Pimpinan, Kanit Tipidter -> /dashboard
 */
export function getDefaultRouteForUser(user?: Partial<User> | null): string {
  if (!user) return '/login';
  const { role, unit } = getNormalizedUserInfo(user);

  if (role === 'staf' || role === 'lapangan') {
    return '/staf';
  }
  if (role === 'kanit' && unit !== 'tipidter') {
    return '/laporan-polisi';
  }
  return '/dashboard';
}

/**
 * Checks whether a given path is allowed for a specific user role.
 */
export function isRouteAllowedForUser(pathname: string, user?: Partial<User> | null): boolean {
  if (!user) return false;

  const { role, unit } = getNormalizedUserInfo(user);

  // Profile is accessible by all authenticated users
  if (pathname.startsWith('/profile')) return true;

  // User Management is ONLY accessible by Admin
  if (pathname.startsWith('/users')) {
    return role === 'admin';
  }

  // Staf input dashboard/actions page
  if (pathname.startsWith('/staf')) {
    return (
      role === 'staf' ||
      role === 'lapangan' ||
      role === 'admin' ||
      role === 'pimpinan' ||
      (role === 'kanit' && unit === 'tipidter')
    );
  }

  // Main Dashboard (/dashboard)
  if (pathname === '/dashboard') {
    if (role === 'admin' || role === 'pimpinan') return true;
    if (role === 'kanit' && unit === 'tipidter') return true;
    return false; // Kanit Non-Tipidter, Staf, Lapangan cannot access /dashboard
  }

  // Data IUP (/data-iup)
  if (pathname.startsWith('/data-iup')) {
    if (role === 'admin' || role === 'pimpinan') return true;
    if (role === 'kanit' && unit === 'tipidter') return true;
    return false;
  }

  // Sector Data Pages (/pertambangan, /perkebunan, /lainnya)
  if (
    pathname.startsWith('/pertambangan') ||
    pathname.startsWith('/perkebunan') ||
    pathname.startsWith('/lainnya')
  ) {
    // Input form (/new) is accessible by Lapangan, Staf, Kanit Tipidter, Pimpinan, Admin
    if (pathname.endsWith('/new')) {
      if (role === 'lapangan' || role === 'staf') return true;
      if (role === 'admin' || role === 'pimpinan') return true;
      if (role === 'kanit' && unit === 'tipidter') return true;
      return false;
    }

    // Edit form (/[id]/edit) is accessible by Admin, Pimpinan, Kanit Tipidter
    if (pathname.includes('/edit')) {
      if (role === 'admin' || role === 'pimpinan') return true;
      if (role === 'kanit' && unit === 'tipidter') return true;
      return false;
    }

    // Main sector table views are accessible by Admin, Pimpinan, Kanit Tipidter
    if (role === 'admin' || role === 'pimpinan') return true;
    if (role === 'kanit' && unit === 'tipidter') return true;
    return false; // Kanit Non-Tipidter, Staf, Lapangan cannot view sector tables
  }

  // Data Perkara / Laporan Polisi (/laporan-polisi)
  if (pathname.startsWith('/laporan-polisi')) {
    // Input form (/new) is accessible by Admin, Pimpinan, Kanit, Staf, Lapangan
    if (pathname.endsWith('/new')) return true;

    // Table view is accessible by Admin, Pimpinan, Kanit (all units), Staf
    if (role === 'admin' || role === 'pimpinan' || role === 'kanit' || role === 'staf') return true;
    return false; // Lapangan cannot view Laporan Polisi table
  }

  return true;
}

/**
 * Checks if user can create master data (Pertambangan, Perkebunan, Lainnya, Laporan Polisi).
 */
export function canCreateMasterData(user?: Partial<User> | null): boolean {
  if (!user) return false;
  const { role, unit } = getNormalizedUserInfo(user);
  return (
    role === 'admin' ||
    role === 'pimpinan' ||
    (role === 'kanit' && unit === 'tipidter') ||
    role === 'staf' ||
    role === 'lapangan'
  );
}

/**
 * Checks permissions for editing sector objects (Pertambangan, Perkebunan, Lainnya).
 */
export function canEditSectorObject(user?: Partial<User> | null): boolean {
  if (!user) return false;
  const { role, unit } = getNormalizedUserInfo(user);
  return role === 'admin' || role === 'pimpinan' || (role === 'kanit' && unit === 'tipidter');
}

/**
 * Checks permissions for deleting documents across the system. ONLY Admin can delete.
 */
export function canDeleteDocument(user?: Partial<User> | null): boolean {
  if (!user) return false;
  const { role } = getNormalizedUserInfo(user);
  return role === 'admin';
}

/**
 * Checks permissions for giving attention (Atensi Pimpinan) on documents.
 */
export function canGiveAttention(user?: Partial<User> | null): boolean {
  if (!user) return false;
  const { role } = getNormalizedUserInfo(user);
  return role === 'admin' || role === 'pimpinan' || role === 'kanit';
}
