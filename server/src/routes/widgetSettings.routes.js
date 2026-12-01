import { Router } from 'express';
import * as widgetSettingsController from '../controllers/widgetSettings.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { updateAllowedOriginsSchema } from '../validators/widget.schemas.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', widgetSettingsController.getWidgetSettings);
router.post('/origins', validate(updateAllowedOriginsSchema, 'body'), widgetSettingsController.updateAllowedOrigins);
router.post('/rotate-key', widgetSettingsController.rotateWidgetKey);

export default router;
