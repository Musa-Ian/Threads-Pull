const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const threadsDownloader = require('./src/threadsDownloaderSimple');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Main endpoint for downloading Threads media
app.post('/api/threads/download', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url) {
      return res.status(400).json({ 
        error: 'URL is required',
        message: 'Please provide a Threads post URL'
      });
    }

    if (!isValidThreadsUrl(url)) {
      return res.status(400).json({
        error: 'Invalid URL',
        message: 'Please provide a valid Threads post URL'
      });
    }

    const media = await threadsDownloader.extractMedia(url);
    
    if (!media || media.length === 0) {
      return res.status(404).json({
        error: 'No media found',
        message: 'No downloadable media found in this Threads post'
      });
    }

    res.json({
      success: true,
      url: url,
      media: media
    });

  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to process the Threads URL'
    });
  }
});

// Stream media directly to client
app.get('/api/threads/stream', async (req, res) => {
  try {
    const { url } = req.query;
    
    if (!url) {
      return res.status(400).json({ error: 'Media URL is required' });
    }

    await threadsDownloader.streamMedia(url, res);
  } catch (error) {
    console.error('Stream error:', error);
    res.status(500).json({ error: 'Failed to stream media' });
  }
});

function isValidThreadsUrl(url) {
  const threadsPatterns = [
    // Main post patterns
    /^https?:\/\/(?:www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+/i,
    // Thread patterns
    /^https?:\/\/(?:www\.)?threads\.(net|com)\/t\/[\w-]+/i,
    // Comment/reply patterns
    /^https?:\/\/(?:www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+\/reply\/[\w-]+/i,
    // Comment ID patterns
    /^https?:\/\/(?:www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+\?.*comment_id=/i
  ];
  
  return threadsPatterns.some(pattern => pattern.test(url));
}

app.listen(PORT, () => {
  console.log(`🚀 Threads Media Downloader running on port ${PORT}`);
  console.log(`📱 Ready to serve iPhone Shortcuts!`);
});