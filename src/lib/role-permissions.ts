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
 * Returns a human-friendly role string for UI display.
 * If user is Pimpinan with a subRole (e.g., Kabag Ops), returns "Pimpinan (Kabag Ops)".
 */
export function getUserRoleDisplay(user?: Partial<User> | null): string {
  if (!user) return '-';
  const { role } = getNormalizedUserInfo(user);
  const rawRole = user.role || '';
  const rawSubRole = user.subRole || '';

  if (role === 'pimpinan') {
    return rawSubRole ? `Pimpinan (${rawSubRole})` : 'Pimpinan';
  }
  return rawRole || '-';
}

/**
 * Determines the default home route when a user logs in or lands on public pages.
 * - Admin & Pimpinan -> /dashboard
 * - Role selain Admin & Pimpinan -> /staf
 */
export function getDefaultRouteForUser(user?: Partial<User> | null): string {
  if (!user) return '/login';
  const { role } = getNormalizedUserInfo(user);

  if (role === 'admin' || role === 'pimpinan') {
    return '/dashboard';
  }
  return '/staf';
}

/**
 * Checks whether a given path is allowed for a specific user role.
 */
export function isRouteAllowedForUser(pathname: string, user?: Partial<User> | null): boolean {
  if (!user) return false;

  const { role, unit } = getNormalizedUserInfo(user);
  const isAdminOrPimpinan = role === 'admin' || role === 'pimpinan';

  // Profile is accessible by all authenticated users
  if (pathname.startsWith('/profile')) return true;

  // User Management is ONLY accessible by Admin
  if (pathname.startsWith('/users')) {
    return role === 'admin';
  }

  // Staf input dashboard/actions page is accessible ONLY by users other than Admin & Pimpinan
  if (pathname.startsWith('/staf')) {
    return !isAdminOrPimpinan;
  }

  // Main Dashboard (/dashboard) is ONLY accessible by Admin and Pimpinan
  if (pathname === '/dashboard' || pathname.startsWith('/dashboard')) {
    return isAdminOrPimpinan;
  }

  // Data IUP (/data-iup) and Data HGU (/data-hgu) are ONLY accessible by Admin and Pimpinan
  if (pathname.startsWith('/data-iup') || pathname.startsWith('/data-hgu')) {
    return isAdminOrPimpinan;
  }

  // Sector Data Pages (/pertambangan, /perkebunan, /lainnya)
  if (
    pathname.startsWith('/pertambangan') ||
    pathname.startsWith('/perkebunan') ||
    pathname.startsWith('/lainnya')
  ) {
    // Input form (/new) is accessible by Admin, Pimpinan, or Tipidter unit personnel
    if (pathname.endsWith('/new')) {
      if (isAdminOrPimpinan) return true;
      return unit === 'tipidter';
    }

    // Edit form (/[id]/edit) and Main sector table views are accessible ONLY by Admin and Pimpinan
    return isAdminOrPimpinan;
  }

  // Data Perkara / Laporan Polisi (/laporan-polisi)
  if (pathname.startsWith('/laporan-polisi')) {
    return true;
  }

  return true;
}

/**
 * Checks if user can create master data (Pertambangan, Perkebunan, Lainnya).
 */
export function canCreateMasterData(user?: Partial<User> | null): boolean {
  if (!user) return false;
  const { role, unit } = getNormalizedUserInfo(user);
  return role === 'admin' || role === 'pimpinan' || unit === 'tipidter';
}

/**
 * Checks permissions for editing sector objects (Pertambangan, Perkebunan, Lainnya).
 */
export function canEditSectorObject(user?: Partial<User> | null): boolean {
  if (!user) return false;
  const { role } = getNormalizedUserInfo(user);
  return role === 'admin' || role === 'pimpinan';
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
  return role === 'admin' || role === 'pimpinan';
}

