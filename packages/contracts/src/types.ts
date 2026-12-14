export type Role = 'user' | 'admin';

/** The verified identity the API Gateway attaches to every internal call. */
export interface Actor { id: string; role: Role; name?: string }

/** Error shape that travels over TCP and is mapped back to HTTP by the gateway. */
export interface RpcErrorShape { statusCode: number; message: string | string[]; error?: string }

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';
export type LearningFormat = 'online' | 'in_person' | 'hybrid' | 'async';
export type CareerStage = 'student' | 'graduate' | 'early_career' | 'experienced' | 'retired';

export interface Paginated<T> { items: T[]; total: number; page: number; pageSize: number }
