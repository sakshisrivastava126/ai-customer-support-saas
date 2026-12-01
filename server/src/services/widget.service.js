import { randomBytes } from 'node:crypto';
import { access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { config } from '../config/env.js';
import { Tenant } from '../models/Tenant.js';
import { AppError } from '../utils/AppError.js';

const WIDGET_KEY_PREFIX = 'pk_';
const WIDGET_KEY_RANDOM_BYTES = 24;
const WIDGET_SCRIPT_URL_PATH = '/widget.js';
const WIDGET_SCRIPT_FILE = fileURLToPath(new URL('../../../widget/dist/widget.js', import.meta.url));
const WIDGET_SETTINGS_FIELDS = 'widgetKey widgetAllowedOrigins';
const WIDGET_TENANT_FIELDS = '_id name slug settings widgetAllowedOrigins';

function widgetNotFoundError() {
  return new AppError(404, 'WIDGET_NOT_FOUND', 'Widget not found');
}

function tenantNotFoundError() {
  return new AppError(404, 'TENANT_NOT_FOUND', 'Tenant not found');
}

export function generateWidgetKey() {
  return `${WIDGET_KEY_PREFIX}${randomBytes(WIDGET_KEY_RANDOM_BYTES).toString('base64url')}`;
}

export function buildEmbedSnippet(widgetKey) {
  return `<script src="${config.publicApiOrigin}${WIDGET_SCRIPT_URL_PATH}" data-key="${widgetKey}" async></script>`;
}

function toWidgetSettings(tenant) {
  return {
    widgetKey: tenant.widgetKey,
    allowedOrigins: tenant.widgetAllowedOrigins ?? [],
    embedSnippet: buildEmbedSnippet(tenant.widgetKey),
  };
}

export async function getTenantByWidgetKey(widgetKey) {
  const tenant = await Tenant.findOne({ widgetKey }).select(WIDGET_TENANT_FIELDS).lean();
  if (!tenant) throw widgetNotFoundError();
  return tenant;
}

export async function getWidgetSettings(tenantId) {
  const tenant = await Tenant.findOne({ _id: tenantId }).select(WIDGET_SETTINGS_FIELDS).lean();
  if (!tenant) throw tenantNotFoundError();
  if (tenant.widgetKey) return toWidgetSettings(tenant);

  const withNewKey = await Tenant.findOneAndUpdate(
    { _id: tenantId, widgetKey: null },
    { $set: { widgetKey: generateWidgetKey() } },
    { returnDocument: 'after', projection: WIDGET_SETTINGS_FIELDS },
  ).lean();
  const current = withNewKey ?? (await Tenant.findOne({ _id: tenantId }).select(WIDGET_SETTINGS_FIELDS).lean());
  return toWidgetSettings(current);
}

export async function updateAllowedOrigins(tenantId, allowedOrigins) {
  const { matchedCount } = await Tenant.updateOne(
    { _id: tenantId },
    { $set: { widgetAllowedOrigins: allowedOrigins } },
    { runValidators: true },
  );
  if (matchedCount === 0) throw tenantNotFoundError();
  return getWidgetSettings(tenantId);
}

export async function rotateWidgetKey(tenantId) {
  const tenant = await Tenant.findOneAndUpdate(
    { _id: tenantId },
    { $set: { widgetKey: generateWidgetKey() } },
    { returnDocument: 'after', projection: WIDGET_SETTINGS_FIELDS },
  ).lean();
  if (!tenant) throw tenantNotFoundError();
  return toWidgetSettings(tenant);
}

export async function getWidgetScriptPath() {
  try {
    await access(WIDGET_SCRIPT_FILE);
  } catch {
    throw new AppError(
      404,
      'WIDGET_SCRIPT_NOT_BUILT',
      'widget.js has not been built yet. Build the widget so widget/dist/widget.js exists, then reload.',
    );
  }
  return WIDGET_SCRIPT_FILE;
}
