export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type Format = 'online' | 'in_person' | 'hybrid' | 'async';
export type Stage = 'student' | 'graduate' | 'early_career' | 'experienced' | 'retired';

export interface Person {
  userId: string; name: string; headline: string; avatarHue: number; careerStage: Stage; location: string;
  yearsExperience: number; mentor: boolean; rating: number; languages?: string[];
}
export type People = Record<string, Person>;

export interface OfferedSkill { id: string; name: string; category: string; level: Level; description: string; teachingExperience: string; availability: string; format: Format; language: string }
export interface WantedSkill { id: string; name: string; category: string; currentLevel: Level; objective: string; format: Format; language: string }
export interface MentorProfile { enabled: boolean; expertise: string[]; topics: string[]; availability: string; format: Format; bio: string; directions: ('traditional' | 'reverse')[]; rating: number; ratingCount: number }
export interface Profile {
  userId: string; name: string; headline: string; bio: string; location: string; languages: string[]; careerStage: Stage;
  yearsExperience: number; fields: string[]; interests: string[]; avatarHue: number; skillsOffered: OfferedSkill[]; skillsWanted: WantedSkill[];
  mentor: MentorProfile; stats: { sessionsTaught: number; sessionsLearned: number }; createdAt: string;
}
export interface Account { id: string; email: string; name: string; role: 'user' | 'admin'; status: string; createdAt: string }

export interface Media { id: string; url: string; kind: 'image' | 'video' | 'audio' | 'document'; name: string; size?: number }
export interface Experience {
  id: string; authorId: string; kind: 'experience' | 'case_study'; title: string; field: string; industry: string; category: string;
  summary: string; situation?: string; challenge: string; approach?: string; lessons: string; advice?: string; tags: string[]; media: Media[];
  yearsInField?: number; status: string; views: number; likeCount: number; saveCount: number; commentCount: number; liked?: boolean; saved?: boolean; createdAt: string;
}
export interface Problem {
  id: string; authorId: string; title: string; field: string; category: string; context: string; challenge: string; tried: string; helpNeeded: string;
  tags: string[]; urgency: 'low' | 'normal' | 'high'; status: 'open' | 'solved'; acceptedResponseId?: string; views: number; responseCount: number;
  following?: boolean; followerCount?: number; createdAt: string; updatedAt: string;
}
export interface ResponseItem {
  id: string; authorId: string; parentId?: string; kind: 'comment' | 'solution' | 'experience' | 'question'; body: string; linkedExperienceId?: string;
  helpful: string[]; helpfulCount: number; accepted: boolean; createdAt: string;
}
export interface Exchange {
  id: string; type: 'credit' | 'direct'; status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed' | 'disputed' | 'resolved';
  requesterId: string; providerId: string; participants: string[]; skill: { id: string; name: string; category?: string }; returnSkill?: { id: string; name: string };
  credits: number; durationMinutes: number; scheduledAt?: string; format: Format; message: string; confirmations: Record<string, string>;
  reviews: { fromId: string; toId: string; rating: number; comment: string; createdAt: string }[];
  dispute?: { byId: string; reason: string; outcome?: string; note?: string };
  timeline: { at: string; by: string; action: string; note?: string }[]; createdAt: string; updatedAt: string;
}
export interface Wallet { userId: string; balance: number; held: number; earned: number; spent: number; activeHolds: { id: string; amount: number; refId: string; createdAt: string }[] }
export interface Transaction { id: string; type: string; amount: number; balanceAfter: number; description: string; ref?: { type: string; id: string }; createdAt: string }
export interface Session { id: string; mentorshipId: string; mentorId: string; menteeId: string; scheduledAt: string; durationMinutes: number; agenda: string; meetingLink: string; status: 'scheduled' | 'completed' | 'cancelled'; notes: string; feedback: { fromId: string; role: string; rating: number; comment: string }[] }
export interface Mentorship {
  id: string; mentorId: string; menteeId: string; participants: string[]; direction: 'traditional' | 'reverse'; topic: string; goals: string; message: string;
  status: 'pending' | 'active' | 'declined' | 'ended' | 'cancelled'; responseNote?: string; createdAt: string; updatedAt: string; sessions?: Session[]; nextSession?: Session | null;
}
export interface Group {
  id: string; slug: string; name: string; tagline: string; description: string; category: string; color: string; icon: string; ownerId: string;
  memberCount: number; postCount: number; guidelines: string; myRole: 'owner' | 'moderator' | 'member' | null; memberPreview: string[]; memberIds?: string[]; lastActivityAt: string; createdAt: string;
}
export interface Post { id: string; groupId: string; authorId: string; kind: 'discussion' | 'resource' | 'session' | 'project'; title: string; body: string; link?: string; eventAt?: string; attendees: string[]; attending: boolean; replies: { id: string; authorId: string; body: string; createdAt: string }[]; replyCount: number; createdAt: string }
export interface Conversation { id: string; kind: 'direct' | 'exchange' | 'mentorship'; participantIds: string[]; context?: { type: string; id: string; title: string }; lastMessage?: { body: string; senderId: string; createdAt: string }; unreadCount?: number; updatedAt: string }
export interface Message { id: string; conversationId: string; senderId: string; body: string; createdAt: string; clientId?: string; pending?: boolean }
export interface Notification { id: string; type: string; title: string; body: string; link?: string; read: boolean; createdAt: string }
export interface Category { id: string; name: string; slug: string; icon: string; description: string; skillCount: number }
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number; people?: People }
