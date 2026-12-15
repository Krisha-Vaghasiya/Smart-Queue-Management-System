
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const { env, missing } = require('./config/env');
const connectDB = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const patientRoutes = require('./routes/patientRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const departmentRoutes = require('./routes/departmentRoutes');
const tokenRoutes = require('./routes/tokenRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const emergencyRoutes = require('./routes/emergencyRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const socketAuth = require('./middleware/socketAuth');

const aiAssistantRoutes = require('./routes/aiAssistantRoutes');
const receptionistRoutes = require('./routes/receptionistRoutes');
const reportRoutes = require('./routes/reportRoutes');
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: env.clientUrl,
    credentials: true,
  },
});
io.use(socketAuth);

// Make Socket.IO accessible through Express controllers
app.set('io', io);

io.on('connection', (socket) => {
  const doctorId = socket.data.doctorId;

  // Join this doctor's private room.
  socket.join(`doctor:${doctorId}`);

  console.log(`Doctor connected: ${doctorId}`);

  socket.on('disconnect', () => {
    console.log(`Doctor disconnected: ${doctorId}`);
  });
});
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(mongoSanitize());

app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', service: 'QTrack API' })
);

// Count only FAILED attempts.
const failedAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many failed attempts. Please try again later.',
  },
});

// Limit password-reset emails.
const resetMailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many reset requests. Please try again later.',
  },
});

app.use(
  [
    '/api/auth/login',
    '/api/auth/signup',
    '/api/auth/reset-password',
    '/api/auth/google',
  ],
  failedAuthLimiter
);

app.use('/api/ai-assistant', aiAssistantRoutes);

app.use('/api/auth/forgot-password', resetMailLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/receptionists', receptionistRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use(errorHandler);

// Start the server only after MongoDB connects successfully.
const startServer = async () => {
  try {
    await connectDB();

    server.listen(env.port, () => {
      console.log(`QTrack API running on port ${env.port}`);
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();
