import { Router } from 'express';
import * as widgetScriptController from '../controllers/widgetScript.controller.js';

const router = Router();

router.get('/', widgetScriptController.serveWidgetScript);

export default router;
