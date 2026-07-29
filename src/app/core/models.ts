export type Role = 'STUDENT' | 'INSTRUCTOR' | 'ADMIN';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED';
export type NotificationType = 'USER_WELCOME' | 'ENROLLMENT_CONFIRMATION' | 'PAYMENT_RECEIPT' | 'ANNOUNCEMENT' | 'CLASS_GROUP_INVITE';

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
  profilePictureUrl: string | null;
  bio: string | null;
}

export interface CommunityQuery {
  search?: string;
  page?: number;
  size?: number;
}

export interface UserRequest {
  username: string;
  email: string;
  fullName: string;
  password: string;
  role: Role;
}

export interface UserUpdateRequest {
  username: string;
  email: string;
  fullName: string;
  role: Role;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  description: string;
  instructorName: string;
  category: string;
  price: number;
  published: boolean;
  createdAt: string;
}

export interface CourseRequest {
  code: string;
  title: string;
  description: string;
  instructorName: string;
  category: string;
  price: number;
  published: boolean;
}

export interface Lesson {
  id: number;
  courseId: number;
  title: string;
  content: string;
  orderIndex: number;
  durationMinutes: number;
}

export interface LessonRequest {
  title: string;
  content: string;
  orderIndex: number;
  durationMinutes: number;
}

export interface LessonMaterial {
  id: number;
  lessonId: number;
  fileName: string;
  contentType: string | null;
  sizeBytes: number | null;
  downloadUrl: string | null;
  uploadedAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface CourseQuery {
  search?: string;
  category?: string;
  page?: number;
  size?: number;
}

export type MembershipStatus = 'INVITED' | 'ACTIVE' | 'DECLINED';

export interface ClassGroup {
  id: number;
  courseId: number;
  courseTitle: string;
  instructorId: number;
  name: string;
  description: string | null;
  memberCount: number;
  createdAt: string;
}

export interface ClassGroupRequest {
  instructorId: number;
  name: string;
  description: string;
}

export interface ClassGroupMember {
  userId: number;
  status: MembershipStatus;
  invitedAt: string;
  respondedAt: string | null;
}

export interface MyClassGroup {
  classGroupId: number;
  name: string;
  description: string | null;
  courseId: number;
  courseTitle: string;
  status: MembershipStatus;
  invitedAt: string;
  respondedAt: string | null;
}

export interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  courseTitle: string;
  enrolledAt: string;
}

export interface EnrollmentRequest {
  userId: number;
  courseId: number;
}

export interface Payment {
  id: number;
  userId: number;
  courseId: number;
  amount: number;
  status: PaymentStatus;
  createdAt: string;
}

export interface PaymentRequest {
  userId: number;
  courseId: number;
  amount: number;
}

export interface Notification {
  id: number;
  userId: number | null;
  recipient: string;
  type: NotificationType;
  message: string;
  createdAt: string;
}

export type AnnouncementAudience = 'ALL' | 'STUDENT' | 'INSTRUCTOR';

export interface AnnouncementRequest {
  subject: string;
  message: string;
  audience: AnnouncementAudience;
}

export type ResourceItemType = 'FOLDER' | 'FILE';

export interface ResourceItem {
  id: number;
  ownerId: number;
  parentId: number | null;
  name: string;
  itemType: ResourceItemType;
  contentType: string | null;
  sizeBytes: number | null;
  downloadUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFolderRequest {
  ownerId: number;
  parentId: number | null;
  name: string;
}

export interface RenameResourceRequest {
  name: string;
}

export interface ResourceQuery {
  ownerId: number;
  parentId?: number | null;
  search?: string;
  page?: number;
  size?: number;
}

export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export interface ChatMessage {
  messageId: string;
  conversationId: string;
  senderId: number;
  recipientId: number;
  content: string | null;
  attachmentFileName: string | null;
  attachmentUrl: string | null;
  status: MessageStatus;
  sentAt: string;
  edited: boolean;
  deleted: boolean;
}

export interface ConversationSummary {
  conversationId: string;
  otherUserId: number;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
}

export type PresenceStatus = 'ONLINE' | 'OFFLINE';

export interface Presence {
  userId: number;
  status: PresenceStatus;
  lastSeenAt: string | null;
}

export interface SendChatMessageRequest {
  senderId: number;
  recipientId: number;
  content: string | null;
  attachmentKey?: string | null;
  attachmentFileName?: string | null;
}

export interface ChatAttachment {
  key: string;
  fileName: string;
  url: string;
}

export interface CursorPageResponse<T> {
  content: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface Achievement {
  type: string;
  title: string;
  description: string;
  earned: boolean;
  earnedAt: string | null;
}

export interface Streak {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  lastActiveDate: string | null;
}

export interface AssistantMessage {
  role: 'USER' | 'ASSISTANT';
  content: string;
  createdAt: string;
}

export interface AssistantChatRequest {
  message: string;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  validationErrors?: Record<string, string>;
}
