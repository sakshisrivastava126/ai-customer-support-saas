import * as widgetService from '../services/widget.service.js';

const WIDGET_SCRIPT_MAX_AGE_MS = 5 * 60 * 1000;

export async function serveWidgetScript(req, res) {
  const scriptPath = await widgetService.getWidgetScriptPath();
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.sendFile(scriptPath, { maxAge: WIDGET_SCRIPT_MAX_AGE_MS });
}
