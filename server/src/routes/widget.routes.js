import { Router } from 'express';
import * as chatController from '../controllers/chat.controller.js';
import * as publicController from '../controllers/public.controller.js';
import { setChatChannel } from '../middleware/chatChannel.js';
import { chatLimiter } from '../middleware/rateLimiters.js';
import { resolveTenantByKey } from '../middleware/resolveTenantByKey.js';
import { validate } from '../middleware/validate.js';
import { widgetCors } from '../middleware/widgetCors.js';
import { feedbackBodySchema, streamChatBodySchema } from '../validators/chat.schemas.js';
import { widgetKeyParamsSchema } from '../validators/widget.schemas.js';

const router = Router();

router.use('/:key', validate(widgetKeyParamsSchema, 'params'), resolveTenantByKey, widgetCors);

router.get('/:key/config', publicController.getResolvedTenantConfig);
router.post(
  '/:key/stream',
  chatLimiter,
  validate(streamChatBodySchema, 'body'),
  setChatChannel('widget'),
  chatController.streamChat,
);
router.post('/:key/feedback', validate(feedbackBodySchema, 'body'), chatController.submitFeedback);

export default router;
