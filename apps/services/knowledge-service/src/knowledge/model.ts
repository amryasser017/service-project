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

const tags = z.array(z.string().trim().toLowerCase().min(1).max(32)).max(10).default([]);
const media = z.array(z.object({
  id: z.string().min(1).max(60),
  url: z.string().regex(/^\/media\/[A-Za-z0-9_\-]+$/, 'Attachments must be uploaded through SkillBridge'),
  kind: z.enum(['image', 'video', 'audio', 'document']),
  name: z.string().trim().min(1).max(120), size: z.number().int().min(0).optional(),
})).max(8).default([]);

export const ExperienceInput = z.object({
  kind: z.enum(['experience', 'case_study']).default('experience'),
  title: z.string().trim().min(8, 'Give your experience a descriptive title (8+ characters)').max(140),
  field: z.string().trim().min(2).max(60), industry: z.string().trim().max(60).default(''),
  category: z.string().trim().min(2).max(60),
  summary: z.string().trim().min(20, 'Write a short summary (20+ characters)').max(400),
  situation: z.string().trim().max(4000).default(''),
  challenge: z.string().trim().min(20, 'Describe the challenge (20+ characters)').max(4000),
  approach: z.string().trim().min(20, 'Explain what you did (20+ characters)').max(6000),
  lessons: z.string().trim().min(10, 'Share at least one lesson learned').max(4000),
  advice: z.string().trim().max(3000).default(''),
  yearsInField: z.number().int().min(0).max(70).optional(),
  tags, media,
});

export const ProblemInput = z.object({
  title: z.string().trim().min(10, 'Summarise the problem in a clear title (10+ characters)').max(140),
  field: z.string().trim().min(2).max(60), category: z.string().trim().min(2).max(60),
  context: z.string().trim().min(20, 'Describe the context (20+ characters)').max(3000),
  challenge: z.string().trim().min(20, 'Describe the challenge (20+ characters)').max(3000),
  tried: z.string().trim().max(2000).default(''),
  helpNeeded: z.string().trim().min(10, 'Say what kind of help you need').max(1000),
  urgency: z.enum(['low', 'normal', 'high']).default('normal'),
  tags,
});

export const ResponseInput = z.object({
  kind: z.enum(['comment', 'solution', 'experience', 'question']).default('comment'),
  body: z.string().trim().min(2).max(5000),
  parentId: z.string().optional(),
  linkedExperienceId: z.string().optional(),
});

export const ReportInput = z.object({
  targetType: z.enum(['experience', 'problem', 'response', 'community_post', 'user']),
  targetId: z.string().min(1).max(60),
  reason: z.enum(['spam', 'harassment', 'misinformation', 'inappropriate', 'other']),
  details: z.string().trim().max(1000).default(''),
});
