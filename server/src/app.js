import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { config } from './config/env.js';
import routes from './routes/index.js';
import widgetScriptRoutes from './routes/widgetScript.routes.js';
import { AppError } from './utils/AppError.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 300;
const WIDGET_API_PATH_PREFIX = '/api/widget/';
const WIDGET_SCRIPT_PATH = '/widget.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet());
const appCors = cors({
  origin: config.clientOrigin,
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Authorization', 'Content-Type'],
});

function isWidgetApiRequest(req) {
  return req.path.toLowerCase().startsWith(WIDGET_API_PATH_PREFIX);
}

app.use((req, res, next) => (isWidgetApiRequest(req) ? next() : appCors(req, res, next)));

if (config.isDev) app.use(morgan('dev'));

app.use(
  rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit: RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new AppError(429, 'RATE_LIMITED', 'Too many requests, please try again later'));
    },
  }),
);

app.use(express.json({ limit: '50kb' }));

app.use(WIDGET_SCRIPT_PATH, widgetScriptRoutes);
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
