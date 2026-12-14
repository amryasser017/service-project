import { Module } from '@nestjs/common';
import { DatabaseModule, newId, nowIso, slugify } from '@skillbridge/service-kit';
import { ProfileController } from './profile/profile.controller.js';
import { ProfileService } from './profile/profile.service.js';
import { DEFAULT_CATEGORIES } from './profile/categories.js';

@Module({
  imports: [
    DatabaseModule.forRoot({
      defaultDbName: 'profile_db',
      setup: async db => {
        const profiles = db.collection('profiles');
        await profiles.createIndex({ userId: 1 }, { unique: true });
        await profiles.createIndex({ 'skillsOffered.key': 1 });
        await profiles.createIndex({ 'skillsWanted.key': 1 });
        await profiles.createIndex({ 'mentor.enabled': 1 });
        await profiles.createIndex({ name: 'text', headline: 'text', bio: 'text', 'skillsOffered.name': 'text', fields: 'text' });
        const categories = db.collection('categories');
        await categories.createIndex({ slug: 1 }, { unique: true });
        if ((await categories.countDocuments()) === 0) {
          await categories.insertMany(DEFAULT_CATEGORIES.map((c, i) => ({ id: newId('cat'), slug: slugify(c.name), order: i, createdAt: nowIso(), ...c })));
        }
      },
    }),
  ],
  controllers: [ProfileController],
  providers: [ProfileService],
})
export class AppModule {}
