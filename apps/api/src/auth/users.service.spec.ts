import { BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';
import type { AdminDao } from '../prisma/dao/data-access.dao';

const admin = {
  id: 'admin-1',
  email: 'admin.taller@example.com',
  name: 'Admin Taller',
  role: 'ADMIN',
  active: true,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
};

describe('UsersService.update', () => {
  let findAdminById: jest.Mock;
  let countActiveAdmins: jest.Mock;
  let updateAdmin: jest.Mock;
  let service: UsersService;

  beforeEach(() => {
    findAdminById = jest.fn().mockResolvedValue(admin);
    countActiveAdmins = jest.fn().mockResolvedValue(1);
    updateAdmin = jest.fn().mockImplementation(async (args) => ({ ...admin, ...args.data }));
    service = new UsersService({
      findAdminById,
      countActiveAdmins,
      updateAdmin,
    } as unknown as AdminDao);
  });

  it('impide que un administrador se desactive a sí mismo', async () => {
    await expect(service.update(admin.id, admin.id, { active: false })).rejects.toBeInstanceOf(BadRequestException);
    expect(updateAdmin).not.toHaveBeenCalled();
  });

  it('impide quitar el último administrador activo', async () => {
    await expect(service.update('otro-admin', admin.id, { role: 'STAFF' })).rejects.toBeInstanceOf(BadRequestException);
    expect(updateAdmin).not.toHaveBeenCalled();
  });

  it('deja cambiar a STAFF cuando queda otro administrador', async () => {
    countActiveAdmins.mockResolvedValue(2);

    const updated = await service.update('otro-admin', admin.id, { role: 'STAFF' });

    expect(updated.role).toBe('STAFF');
    expect(updateAdmin).toHaveBeenCalled();
  });
});
