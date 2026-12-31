import { Readable } from 'stream';
import express, { Router, type IRouter, type Request, type Response } from 'express';
import * as local from '../lib/localStorage';

import { ObjectPermission } from '../lib/objectAcl';
import { loadActor } from '../lib/adminAccess';
import {
  ObjectNotFoundError,
  ObjectStorageService,
} from '../lib/objectStorage';

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

/**
 * GET /storage/objects/*
 *
 * Serve uploaded files from the storage folder.
 * These are protected with authentication and ACL checks.
 */
router.get('/storage/objects/*path', async (req: Request, res: Response) => {
  try {
    const actor = await loadActor(req);
    if (!actor) {
      res.status(401).json({ error: 'Sign in to continue.' });
      return;
    }
    const raw = req.params.path;
    const wildcardPath = Array.isArray(raw) ? raw.join('/') : raw;
    if (!/^uploads\/[a-f0-9-]{36}$/i.test(wildcardPath)) {
      res.status(404).json({ error: 'Object not found' });
      return;
    }
    const objectPath = `/objects/${wildcardPath}`;
    const objectFile =
      await objectStorageService.getObjectEntityFile(objectPath);
    const canAccess = await objectStorageService.canAccessObjectEntity({
      userId: actor.userId,
      objectFile,
      requestedPermission: ObjectPermission.READ,
    });
    if (!canAccess) {
      res.status(403).json({ error: 'You do not have access to this file.' });
      return;
    }

    const response = await objectStorageService.downloadObject(objectFile);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.setHeader('Content-Disposition', 'attachment');

    if (response.body) {
      const nodeStream = Readable.fromWeb(
        response.body as ReadableStream<Uint8Array>,
      );
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      req.log.warn({ err: error }, 'Object not found');
      res.status(404).json({ error: 'Object not found' });
      return;
    }
    req.log.error({ err: error }, 'Error serving object');
    res.status(500).json({ error: 'Failed to serve object' });
  }
});

/** Receives uploads; files are kept in the storage folder on this computer or server. */
router.put('/storage/local-upload/:id', express.raw({ type: () => true, limit: '20mb' }), async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!local.validUpload(id, String(req.query.expires), String(req.query.sig)) || !Buffer.isBuffer(req.body)) {
    res.status(403).json({ error: 'This upload link is not valid.' });
    return;
  }
  try {
    await local.saveFile(id, req.body, req.get('content-type') ?? 'application/octet-stream');
    res.status(200).end();
  } catch (error) {
    req.log.warn({ err: error }, 'Upload rejected');
    res.status(409).json({ error: 'This upload link has already been used.' });
  }
});

export default router;
