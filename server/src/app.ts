import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/error.middleware';
import authRoutes from './routes/auth.routes';
import bookRoutes from './routes/book.routes';
import readingListRoutes from './routes/readingList.routes';
import borrowRoutes from './routes/borrow.routes';
import bookingRoutes from './routes/booking.routes';
import reviewRoutes from './routes/review.routes';
import adminRoutes from './routes/admin.routes';
import studyRoutes from './routes/study.routes';
import scholarRoutes from './routes/scholar.routes';
import gamificationRoutes from './routes/gamification.routes';
import waitlistRoutes from './routes/waitlist.routes';
import recommendationRoutes from './routes/recommendation.routes';
import studyGroupRoutes from './routes/studyGroup.routes';
import assistantRoutes from './routes/assistant.routes';
import suggestionRoutes from './routes/suggestion.routes';
import membershipRoutes from './routes/membership.routes';
import telemetryRoutes from './routes/telemetry.routes';

const app = express();

const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = ['http://localhost:5173', ...configuredOrigins];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());

// Health check for Render & deployment verification
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/reading-list', readingListRoutes);
app.use('/api/borrows', borrowRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/study', studyRoutes);
app.use('/api/scholar', scholarRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/groups', studyGroupRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/suggestions', suggestionRoutes);
app.use('/api/membership', membershipRoutes);
app.use('/api/telemetry', telemetryRoutes);

// Global error handler (must be last)
app.use(errorHandler);

export default app;
