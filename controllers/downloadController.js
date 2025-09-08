const threadsService = require('../services/threadsService');
const metaService = require('../services/metaService');

class DownloadController {
  async downloadMedia(req, res) {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ 
          error: 'URL is required',
          message: 'Please provide a valid media URL'
        });
      }

      let media = [];
      let platform = 'unknown';

      // Try Threads first
      if (threadsService.isValidUrl(url)) {
        platform = 'threads';
        console.log('🎯 Detected Threads URL');
        media = await threadsService.downloadMedia(url);
      }
      // Fallback to Instagram/Facebook
      else if (metaService.isValidUrl(url)) {
        platform = 'instagram/facebook';
        console.log('📷 Detected Instagram/Facebook URL, using metadownloader');
        media = await metaService.downloadMedia(url);
      }
      else {
        return res.status(400).json({
          error: 'Unsupported URL',
          message: 'Please provide a valid Threads, Instagram, or Facebook URL',
          supported: [
            'https://www.threads.com/@username/post/...',
            'https://www.instagram.com/...',
            'https://www.facebook.com/...'
          ]
        });
      }

      if (!media || media.length === 0) {
        return res.status(404).json({
          error: 'No media found',
          message: `No downloadable media found in this ${platform} post`
        });
      }

      res.json({
        success: true,
        platform: platform,
        url: url,
        media_count: media.length,
        media: media
      });

    } catch (error) {
      console.error('💥 Download error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: 'Failed to process the media URL',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  async streamMedia(req, res) {
    try {
      const { url } = req.query;
      
      if (!url) {
        return res.status(400).json({ error: 'Media URL is required' });
      }

      // Use threads service for streaming (it handles all URLs)
      await threadsService.streamMedia(url, res);
      
    } catch (error) {
      console.error('🌊 Stream error:', error);
      res.status(500).json({ 
        error: 'Failed to stream media',
        message: error.message 
      });
    }
  }
}

module.exports = new DownloadController();