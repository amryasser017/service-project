import { z } from '@skillbridge/service-kit';

/** Values shared by the profile DTOs and the service. */
export const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'] as const;
export const FORMATS = ['online', 'in_person', 'hybrid', 'async'] as const;
export const tagList = (max: number) => z.array(z.string().trim().min(1).max(40)).max(max);
export const STAGES = ['student', 'graduate', 'early_career', 'experienced', 'retired'] as const;
