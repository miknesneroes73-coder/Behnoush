import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { AdminDao } from '../prisma/dao/data-access.dao';
import { isStaffRole, type StaffRole } from './roles';

export type PublicStaffUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  createdAt: string;
};

type StaffRecord = {
  id: string;
  email: string;
  name: string;
  role: string;
  active: boolean;
  createdAt: Date;
};

/**
 * Alta y mantenimiento de las cuentas del panel.
 * Un administrador no puede quitarse el rol ni apagarse a sí mismo, y siempre queda al menos un ADMIN activo.
 */
@Injectable()
export class UsersService {
  constructor(private readonly adminDao: AdminDao) {}

  /** Lista las cuentas del panel, sin la contraseña. */
  async list(): Promise<PublicStaffUser[]> {
    const users = await this.adminDao.listAdmins();
    return users.map((user) => this.toPublic(user));
  }

  /** Crea una cuenta ADMIN o STAFF con la contraseña cifrada. */
  async create(input: { email: string; password: string; role: string; name?: string }): Promise<PublicStaffUser> {
    const email = input.email.trim().toLowerCase();
    const role = this.parseRole(input.role);
    if (await this.adminDao.findAdminByEmail(email)) {
      throw new ConflictException('Ya existe una cuenta con ese correo');
    }
    const created = await this.adminDao.createAdmin({
      email,
      name: input.name?.trim() ?? '',
      role,
      active: true,
      passwordHash: await bcrypt.hash(input.password, 10),
    });
    return this.toPublic(created);
  }

  /**
   * Cambia rol, actividad, nombre o contraseña.
   * Rechaza dejar el panel sin un administrador activo y rechaza que alguien se desactive a sí mismo.
   */
  async update(
    actorId: string,
    id: string,
    input: { role?: string; active?: boolean; name?: string; password?: string },
  ): Promise<PublicStaffUser> {
    const target = await this.adminDao.findAdminById(id);
    if (!target) throw new NotFoundException('No encontramos esa cuenta');
    const nextRole = input.role === undefined ? this.parseRole(target.role) : this.parseRole(input.role);
    const nextActive = input.active ?? target.active;
    if (actorId === id && (nextRole !== target.role || nextActive === false)) {
      throw new BadRequestException('No puedes cambiar tu propio rol ni desactivarte');
    }
    const removesLastAdmin = target.role === 'ADMIN' && target.active && (nextRole !== 'ADMIN' || !nextActive);
    if (removesLastAdmin && (await this.adminDao.countActiveAdmins()) <= 1) {
      throw new BadRequestException('Tiene que quedar un administrador activo');
    }
    const updated = await this.adminDao.updateAdmin({
      where: { id },
      data: {
        role: nextRole,
        active: nextActive,
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.password ? { passwordHash: await bcrypt.hash(input.password, 10) } : {}),
      },
    });
    return this.toPublic(updated);
  }

  private parseRole(role: string): StaffRole {
    if (!isStaffRole(role)) throw new BadRequestException('El rol no es válido');
    return role;
  }

  private toPublic(user: StaffRecord): PublicStaffUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
