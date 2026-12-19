export type User = {
  id: string;
  name: string;
  email: string;
  role: 'manager' | 'user';
  totpEnabledAt: string | null;
  createdAt: string;
};
export type Session = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; name: string; email: string; role: 'manager' | 'user' };
};
export type LoginResult =
  | {
      accessToken: string;
      refreshToken: string;
      user: { id: string; name: string; email: string; role: 'manager' | 'user' };
    }
  | { twoFactorRequired: true };
export type TwoFactorSetup = { secret: string; otpauthUrl: string };
export type TwoFactorEnabled = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; name: string; email: string; role: 'manager' | 'user' };
  recoveryCodes: string[];
};
export type Project = {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'archived' | 'pending';
  ownerId: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};
export type ProjectDetail = {
  id: string;
  name: string;
  description: string | null;
  status: 'active' | 'completed' | 'archived' | 'pending';
  ownerId: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  Owner: { id: string; name: string; email: string };
};
export type Member = { projectId: string; userId: string; createdAt: string };
export type MemberDetail = {
  projectId: string;
  userId: string;
  createdAt: string;
  User: { id: string; name: string; email: string };
};
export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  tags: string[];
  dueDate: string | null;
  projectId: string;
  assigneeId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  Project: { id: string; name: string; ownerId: string };
  Assignee: { id: string; name: string; email: string } | null;
};
export type Comment = { id: string; taskId: string; userId: string | null; body: string; createdAt: string };
export type CommentDetail = {
  id: string;
  taskId: string;
  userId: string | null;
  body: string;
  createdAt: string;
  User: { id: string; name: string } | null;
};
export type HistoryEntry = {
  id: number;
  taskId: string;
  userId: string | null;
  action: string;
  changes: Record<string, { from: unknown; to: unknown }> | null;
  createdAt: string;
  User: { id: string; name: string } | null;
};
export type Attachment = {
  id: string;
  taskId: string;
  userId: string | null;
  name: string;
  size: number;
  createdAt: string;
  User: { id: string; name: string } | null;
};
export type Invitation = {
  id: number;
  email: string;
  role: 'manager' | 'user';
  expiresAt: string;
  invitedBy: string | null;
  createdAt: string;
};
export type CreatedInvitation = {
  id: number;
  email: string;
  role: 'manager' | 'user';
  expiresAt: string;
  token?: string;
};
export type AuditLog = {
  id: number;
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  targetId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
};
export type Summary = {
  total: number;
  overdue: number;
  byStatus: Record<'pending' | 'in-progress' | 'completed' | 'cancelled', number>;
};
export type ProjectProgress = {
  id: string;
  name: string;
  status: 'active' | 'completed' | 'archived' | 'pending';
  total: number;
  completed: number;
  overdue: number;
  progress: number;
};
export type Pagination = { page: number; limit: number; totalItems: number; totalPages: number };
export type Data<T> = { success: true; data: T };
export type Page<T> = { success: true; data: T[]; pagination: Pagination };
export type ApiErrorBody = {
  success: false;
  code: string;
  message: string;
  details?: Record<string, unknown>[];
};
