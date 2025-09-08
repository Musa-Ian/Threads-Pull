// Move our existing threads downloader to services
const threadsDownloader = require('../src/threadsDownloaderSimple');
const cache = require('../src/cache');

class ThreadsService {
  async downloadMedia(url) {
    // Check cache first
    const cached = cache.getCachedMediaExtraction(url);
    if (cached) {
      return cached;
    }

    // Extract media
    const media = await threadsDownloader.extractMedia(url);
    
    // Cache the result
    if (media && media.length > 0) {
      cache.cacheMediaExtraction(url, media);
    }
    
    return media;
  }

  async streamMedia(mediaUrl, res) {
    return await threadsDownloader.streamMedia(mediaUrl, res);
  }

  isValidUrl(url) {
    const threadsPatterns = [
      /^https?:\/\/(?:www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+/i,
      /^https?:\/\/(?:www\.)?threads\.(net|com)\/t\/[\w-]+/i,
      /^https?:\/\/(?:www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+\/reply\/[\w-]+/i,
      /^https?:\/\/(?:www\.)?threads\.(net|com)\/@[\w.]+\/post\/[\w-]+\?.*comment_id=/i
    ];
    
    return threadsPatterns.some(pattern => pattern.test(url));
  }
}

module.exports = new ThreadsService();