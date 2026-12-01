import * as widgetService from '../services/widget.service.js';

export async function getWidgetSettings(req, res) {
  res.json(await widgetService.getWidgetSettings(req.user.tenantId));
}

export async function updateAllowedOrigins(req, res) {
  res.json(await widgetService.updateAllowedOrigins(req.user.tenantId, req.body.allowedOrigins));
}

export async function rotateWidgetKey(req, res) {
  res.json(await widgetService.rotateWidgetKey(req.user.tenantId));
}
