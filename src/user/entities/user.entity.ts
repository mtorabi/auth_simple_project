import { Role } from '@prisma/client';

export class User {
  id: number;
  firstName?: string;
  lastName?: string;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
  credential?: {
    id: number;
    email: string;
  };
}
