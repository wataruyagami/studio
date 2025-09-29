"use client";

import type { User } from '@/lib/types';
import { users } from '@/lib/data';

// This is a mock hook. In a real application, you would fetch the current user
// from an authentication context or an API endpoint.
export const useUser = (): User => {
  // To test different roles, change the index to 1 for 'user'
  return users[0]; // 0 for 'administrator', 1 for 'user'
};
