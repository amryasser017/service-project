'use client';
import { AppShell } from '@/components/shell';
import { PageHeader } from '@/components/ui';
import { ExperienceForm } from '@/components/experience-form';

export default function NewExperience() {
  return (
    <AppShell requireAuth>
      <PageHeader eyebrow="Experience Legacy" title="Share an experience" description="What you learned the hard way can save someone years. Write it in your own words; structure helps readers find and use it." />
      <ExperienceForm />
    </AppShell>
  );
}
