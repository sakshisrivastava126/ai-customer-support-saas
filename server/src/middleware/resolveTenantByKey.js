import { getTenantByWidgetKey } from '../services/widget.service.js';

export async function resolveTenantByKey(req, res, next) {
  req.tenant = await getTenantByWidgetKey(req.params.key);
  next();
}
