const NodeCache = require('node-cache');

// Cache configuration
const cache = new NodeCache({
  stdTTL: 3600, // 1 hour default TTL
  checkperiod: 600, // Check for expired keys every 10 minutes
  useClones: false // Don't clone values for better performance
});

// Cache keys
const CACHE_KEYS = {
  MEDIA_EXTRACT: 'media_extract_',
  PAGE_CONTENT: 'page_content_'
};

class CacheService {
  
  // Cache media extraction results
  cacheMediaExtraction(url, data) {
    const key = CACHE_KEYS.MEDIA_EXTRACT + this.generateKey(url);
    cache.set(key, data);
    console.log(`💾 Cached media extraction for: ${url.substring(0, 50)}...`);
  }

  // Get cached media extraction
  getCachedMediaExtraction(url) {
    const key = CACHE_KEYS.MEDIA_EXTRACT + this.generateKey(url);
    const data = cache.get(key);
    if (data) {
      console.log(`⚡ Cache hit for: ${url.substring(0, 50)}...`);
    }
    return data;
  }

  // Cache page content
  cachePageContent(url, html) {
    const key = CACHE_KEYS.PAGE_CONTENT + this.generateKey(url);
    cache.set(key, html, 1800); // 30 minutes TTL for page content
  }

  // Get cached page content
  getCachedPageContent(url) {
    const key = CACHE_KEYS.PAGE_CONTENT + this.generateKey(url);
    return cache.get(key);
  }

  // Generate cache key from URL
  generateKey(url) {
    return url
      .replace(/[?&]xmt=[^&]+/g, '') // Remove xmt parameter
      .replace(/[?&]utm_[^=]*=[^&]*/g, '') // Remove utm parameters
      .replace(/https?:\/\//g, '')
      .replace(/[^a-zA-Z0-9]/g, '_')
      .substring(0, 100);
  }

  // Clear specific URL from cache
  clearUrl(url) {
    const baseKey = this.generateKey(url);
    const mediaKey = CACHE_KEYS.MEDIA_EXTRACT + baseKey;
    const pageKey = CACHE_KEYS.PAGE_CONTENT + baseKey;
    
    cache.del([mediaKey, pageKey]);
    console.log(`🗑️  Cleared cache for: ${url.substring(0, 50)}...`);
  }

  // Get cache stats
  getStats() {
    return {
      keys: cache.keys().length,
      hits: cache.getStats().hits,
      misses: cache.getStats().misses,
      ksize: cache.getStats().ksize,
      vsize: cache.getStats().vsize
    };
  }

  // Clear all cache
  clear() {
    cache.flushAll();
    console.log('🧹 Cache cleared');
  }
}

module.exports = new CacheService();