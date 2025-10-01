
"use client";

import type { User } from '@/lib/types';
import { users } from '@/lib/data';

// This is a mock hook. In a real application, you would fetch the current user
// from an authentication context or an API endpoint.
export const useUser = (): User => {
  // To test different roles, change the index
  // 0: Admin, 1: Staf, 2: Pimpinan
  return users[0];
};
