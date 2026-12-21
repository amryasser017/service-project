import { z } from '@skillbridge/service-kit';

export type Visibility = 'published' | 'hidden';
export interface Media { id: string; url: string; kind: 'image' | 'video' | 'audio' | 'document'; name: string; size?: number }

export interface Experience {
  id: string; authorId: string; kind: 'experience' | 'case_study'; title: string; field: string; industry: string;
  category: string; summary: string; situation: string; challenge: string; approach: string; lessons: string;
  advice: string; tags: string[]; media: Media[]; yearsInField?: number; status: Visibility;
  views: number; likes: string[]; likeCount: number; saveCount: number; commentCount: number;
  createdAt: string; updatedAt: string;
}

export interface Problem {
  id: string; authorId: string; title: string; field: string; category: string; context: string; challenge: string;
  tried: string; helpNeeded: string; tags: string[]; urgency: 'low' | 'normal' | 'high'; status: 'open' | 'solved';
  visibility: Visibility; acceptedResponseId?: string; views: number; responseCount: number; followers: string[];
  createdAt: string; updatedAt: string;
}

export interface Response {
  id: string; targetType: 'problem' | 'experience'; targetId: string; authorId: string; parentId?: string;
  kind: 'comment' | 'solution' | 'experience' | 'question'; body: string; linkedExperienceId?: string;
  helpful: string[]; helpfulCount: number; accepted: boolean; status: Visibility; createdAt: string; updatedAt: string;
}

export interface Report {
  id: string; reporterId: string; targetType: 'experience' | 'problem' | 'response' | 'community_post' | 'user';
  targetId: string; reason: string; details: string; status: 'open' | 'dismissed' | 'actioned';
  resolution?: string; resolvedBy?: string; createdAt: string; resolvedAt?: string;
}

export const tagsSchema = z.array(z.string().trim().toLowerCase().min(1).max(32)).max(10).default([]);
export const mediaSchema = z.array(z.object({
  id: z.string().min(1).max(60),
  url: z.string().regex(/^\/media\/[A-Za-z0-9_\-]+$/, 'Attachments must be uploaded through SkillBridge'),
  kind: z.enum(['image', 'video', 'audio', 'document']),
  name: z.string().trim().min(1).max(120), size: z.number().int().min(0).optional(),
})).max(8).default([]);

