import { isStaffRole, roleAllowed } from './roles';

describe('roles del panel', () => {
  it('solo admite ADMIN y STAFF', () => {
    expect(isStaffRole('ADMIN')).toBe(true);
    expect(isStaffRole('STAFF')).toBe(true);
    expect(isStaffRole('CUSTOMER')).toBe(false);
    expect(isStaffRole('admin')).toBe(false);
  });

  it('deja pasar un rol incluido y rechaza el resto', () => {
    expect(roleAllowed('ADMIN', ['ADMIN'])).toBe(true);
    expect(roleAllowed('STAFF', ['ADMIN', 'STAFF'])).toBe(true);
    expect(roleAllowed('STAFF', ['ADMIN'])).toBe(false);
    expect(roleAllowed(undefined, ['ADMIN'])).toBe(false);
  });
});
