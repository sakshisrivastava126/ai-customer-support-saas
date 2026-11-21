export const ROLES = Object.freeze({ ADMIN: 'admin', STAFF: 'user' });

export const ROLE_LABELS = Object.freeze({ [ROLES.ADMIN]: 'Admin', [ROLES.STAFF]: 'Staff' });

export function homePathFor(role) {
  return role === ROLES.ADMIN ? '/admin/documents' : '/admin/conversations';
}
