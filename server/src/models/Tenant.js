import mongoose from 'mongoose';

const TENANT_NAME_MAX_LENGTH = 100;
const TENANT_SLUG_PATTERN = /^[a-z0-9-]{3,40}$/;
const DEFAULT_BOT_NAME = 'Support Assistant';
const DEFAULT_WELCOME_MESSAGE = 'Hi! How can I help you today?';
const WIDGET_KEY_PATTERN = /^pk_[A-Za-z0-9_-]{24,64}$/;
const MAX_WIDGET_ALLOWED_ORIGINS = 10;

function withinOriginLimit(origins) {
  return origins.length <= MAX_WIDGET_ALLOWED_ORIGINS;
}

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: TENANT_NAME_MAX_LENGTH },
    slug: { type: String, required: true, lowercase: true, match: TENANT_SLUG_PATTERN },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    settings: {
      botName: { type: String, default: DEFAULT_BOT_NAME },
      welcomeMessage: { type: String, default: DEFAULT_WELCOME_MESSAGE },
    },
    widgetKey: { type: String, match: WIDGET_KEY_PATTERN },
    widgetAllowedOrigins: {
      type: [String],
      default: [],
      validate: { validator: withinOriginLimit, message: `at most ${MAX_WIDGET_ALLOWED_ORIGINS} origins` },
    },
  },
  { timestamps: true },
);

tenantSchema.index({ slug: 1 }, { unique: true });
tenantSchema.index(
  { widgetKey: 1 },
  { unique: true, partialFilterExpression: { widgetKey: { $type: 'string' } } },
);

export const Tenant = mongoose.model('Tenant', tenantSchema);
