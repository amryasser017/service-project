'use client';
import { use } from 'react';
import { AppShell } from '@/components/shell';
import { PageHeader, Skeleton } from '@/components/ui';
import { ExperienceForm } from '@/components/experience-form';
import { useApi } from '@/lib/hooks';
import type { Experience } from '@/lib/types';

export default function EditExperience({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data } = useApi<{ experience: Experience }>(`/experiences/${id}`);
  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Experience Legacy" title="Edit experience" />
      {data ? <ExperienceForm id={id} initial={{ ...data.experience, situation: data.experience.situation ?? '', approach: data.experience.approach ?? '', advice: data.experience.advice ?? '' }} /> : <Skeleton className="h-96" />}
    </AppShell>
  );
}
