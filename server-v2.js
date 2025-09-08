const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const downloadRoutes = require('./routes/downloadRoutes');
const cache = require('./src/cache');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Logging middleware
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// Health check endpoint
app.get('/health', (req, res) => {
  const cacheStats = cache.getStats();
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '2.0.0',
    features: ['threads', 'instagram', 'facebook'],
    architecture: 'modular',
    cache: {
      enabled: true,
      ...cacheStats
    },
    uptime: process.uptime()
  });
});

// Cache management endpoint
app.get('/admin/cache', (req, res) => {
  res.json({
    stats: cache.getStats(),
    message: 'Cache statistics'
  });
});

app.delete('/admin/cache', (req, res) => {
  cache.clear();
  res.json({
    success: true,
    message: 'Cache cleared successfully'
  });
});

// API routes
app.use('/api', downloadRoutes);

// Root endpoint with API info
app.get('/', (req, res) => {
  res.json({
    name: 'Threads Pull API',
    version: '2.0.0',
    description: 'Enhanced backend service for pulling media from Threads, Instagram, and Facebook',
    endpoints: {
      health: 'GET /health',
      download: 'POST /api/download',
      stream: 'GET /api/stream?url=<media_url>'
    },
    platforms: ['Threads', 'Instagram', 'Facebook'],
    optimized_for: 'iPhone Shortcuts',
    github: 'https://github.com/Musa-Ian/Threads-Pull'
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('🚨 Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: 'Something went wrong',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Threads Pull v2.0 running on port ${PORT}`);
  console.log(`📱 Pull media from Threads, Instagram & Facebook!`);
  console.log(`🎯 Optimized for iPhone Shortcuts integration`);
  console.log(`🏗️  Enhanced modular architecture`);
});