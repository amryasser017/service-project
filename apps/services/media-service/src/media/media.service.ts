import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { Actor } from '@skillbridge/contracts';
import { badRequest, DatabaseService, forbidden, newId, notFound, nowIso, PUBLIC, ServiceError } from '@skillbridge/service-kit';
import type { Response } from 'express';
import { GridFSBucket } from 'mongodb';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const TYPES: Record<string, 'image' | 'video' | 'audio' | 'document'> = {
  'image/jpeg': 'image', 'image/png': 'image', 'image/webp': 'image', 'image/gif': 'image',
  'video/mp4': 'video', 'video/webm': 'video', 'video/quicktime': 'video',
  'audio/mpeg': 'audio', 'audio/mp4': 'audio', 'audio/x-m4a': 'audio', 'audio/wav': 'audio', 'audio/webm': 'audio', 'audio/ogg': 'audio',
  'application/pdf': 'document',
};
const LIMITS = { image: 8, video: 100, audio: 30, document: 15 }; // MB

interface FileDoc { id: string; ownerId: string; name: string; type: string; kind: string; size: number; createdAt: string }

/**
 * Stores files as they are: no transcoding, no transcription. Media is meant to be
 * watched or listened to directly (a deliberate cost decision from the product brief).
 * The bytes live in media-service's own MongoDB database (GridFS bucket "uploads"), so the
 * service is stateless and runs the same way locally and on serverless hosting (Vercel).
 */
@Injectable()
export class MediaService implements OnModuleInit {
  private readonly logger = new Logger('MediaService');
  private bucket!: GridFSBucket;
  constructor(private readonly db: DatabaseService) {}
  private get files() { return this.db.collection<FileDoc>('files'); }

  onModuleInit() {
    this.bucket = new GridFSBucket(this.db.database, { bucketName: 'uploads' });
    this.logger.log('Storing uploads in GridFS (bucket "uploads")');
  }

  private async deleteBytes(id: string) {
    const found = await this.bucket.find({ filename: id }).toArray();
    await Promise.all(found.map(f => this.bucket.delete(f._id).catch(() => undefined)));
  }

  async store(actor: Actor, body: Readable, rawType: string, rawName: string, length: number) {
    const type = (rawType || '').split(';')[0]!.trim().toLowerCase();
    const kind = TYPES[type];
    if (!kind) throw badRequest('Unsupported file type. Use JPG, PNG, WEBP, GIF, MP4, WEBM, MOV, MP3, M4A, WAV, OGG or PDF.');
    const max = LIMITS[kind] * 1024 * 1024;
    if (!length || length > max) throw new ServiceError(413, `This ${kind} is too large (max ${LIMITS[kind]} MB)`);
    const name = decodeURIComponent(rawName || 'attachment').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 120) || 'attachment';
    const id = newId('med', 16);
    let received = 0;
    body.on('data', (chunk: Buffer) => { received += chunk.length; if (received > max) body.destroy(new ServiceError(413, 'File too large')); });
    try {
      await pipeline(body, this.bucket.openUploadStream(id, { metadata: { type } }));
    } catch (e) {
      await this.deleteBytes(id);
      throw e instanceof ServiceError ? e : badRequest('Upload was interrupted');
    }
    const doc: FileDoc = { id, ownerId: actor.id, name, type, kind, size: received, createdAt: nowIso() };
    await this.files.insertOne({ ...doc });
    return { id, url: `/media/${id}`, kind, name, size: received, type };
  }

  async meta(id: string) {
    const f = await this.files.findOne({ id }, PUBLIC);
    if (!f) throw notFound('File not found');
    return f;
  }

  async stream(id: string, range: string | undefined, res: Response) {
    const f = await this.meta(id);
    const stored = (await this.bucket.find({ filename: f.id }).limit(1).toArray())[0];
    if (!stored) throw notFound('File not found');
    const size = stored.length;
    res.setHeader('Content-Type', f.type);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=86400, immutable');
    res.setHeader('Content-Disposition', `${f.kind === 'document' ? 'inline' : 'inline'}; filename="${encodeURIComponent(f.name)}"`);
    const m = range?.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      const start = m[1] ? Number(m[1]) : 0;
      const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end) { res.status(416).setHeader('Content-Range', `bytes */${size}`); return res.end(); }
      res.status(206).setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
      res.setHeader('Content-Length', end - start + 1);
      return this.bucket.openDownloadStreamByName(f.id, { start, end: end + 1 }).pipe(res);
    }
    res.setHeader('Content-Length', size);
    return this.bucket.openDownloadStreamByName(f.id).pipe(res);
  }

  async remove(actor: Actor, id: string) {
    const f = await this.files.findOne({ id });
    if (!f) throw notFound('File not found');
    if (f.ownerId !== actor.id && actor.role !== 'admin') throw forbidden('Only the owner can delete this file');
    await this.files.deleteOne({ id });
    await this.deleteBytes(id);
    return { deleted: true };
  }
}
