const axios = require('axios');
const cheerio = require('cheerio');

class SimpleThreadsDownloader {
  constructor() {
    this.userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  }

  async extractMedia(threadsUrl) {
    try {
      // Clean the URL
      const cleanUrl = this.cleanUrl(threadsUrl);
      console.log('🔗 Clean URL:', cleanUrl);

      // Extract post ID
      const postId = this.extractPostId(cleanUrl);
      console.log('🆔 Post ID:', postId);

      if (!postId) {
        throw new Error('Unable to extract post ID from URL');
      }

      // Fetch the page HTML
      const html = await this.fetchPage(cleanUrl);
      console.log('📄 Page fetched, size:', html.length);

      // Extract media from HTML
      const media = await this.extractMediaFromHtml(html, postId);
      console.log('🎯 Media extracted:', media.length, 'items');

      return media;

    } catch (error) {
      console.error('❌ Extract media error:', error.message);
      throw error;
    }
  }

  cleanUrl(url) {
    // Remove query parameters that might interfere
    return url.split('?')[0];
  }

  extractPostId(url) {
    const patterns = [
      // Main post patterns
      /threads\.com\/@[^\/]+\/post\/([^\/\?&]+)/i,
      /threads\.net\/@[^\/]+\/post\/([^\/\?&]+)/i,
      // Comment/reply patterns (captures main post ID for now)
      /threads\.com\/@[^\/]+\/post\/([^\/\?&]+)\/reply\/[^\/\?&]+/i,
      /threads\.net\/@[^\/]+\/post\/([^\/\?&]+)\/reply\/[^\/\?&]+/i,
      // Thread-specific patterns
      /threads\.com\/t\/([^\/\?&]+)/i,
      /threads\.net\/t\/([^\/\?&]+)/i
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[1];
      }
    }
    return null;
  }

  isCommentUrl(url) {
    const commentPatterns = [
      /\/reply\//i,
      /\/comment\//i,
      /comment_id=/i
    ];
    return commentPatterns.some(pattern => pattern.test(url));
  }

  async fetchPage(url) {
    const headers = {
      'User-Agent': this.userAgent,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1'
    };

    const response = await axios.get(url, { 
      headers, 
      timeout: 30000,
      maxRedirects: 5
    });
    
    return response.data;
  }

  async extractMediaFromHtml(html, postId) {
    const $ = cheerio.load(html);
    const media = [];

    // Strategy 1: Look for JSON-LD or embedded JSON data
    $('script[type*="json"]').each((i, element) => {
      try {
        const jsonText = $(element).text();
        const urls = this.extractUrlsFromText(jsonText);
        urls.forEach(url => {
          if (this.isValidMediaUrl(url)) {
            media.push({
              type: this.getMediaType(url),
              url: url,
              quality: this.estimateQuality(url),
              source: 'json-script'
            });
          }
        });
      } catch (e) {
        // Ignore JSON parsing errors
      }
    });

    // Strategy 2: Look for img tags with high-quality sources
    $('img').each((i, element) => {
      const src = $(element).attr('src') || $(element).attr('data-src');
      if (src && this.isValidMediaUrl(src)) {
        media.push({
          type: 'image',
          url: src,
          quality: this.estimateQuality(src),
          width: $(element).attr('width'),
          height: $(element).attr('height'),
          source: 'img-tag'
        });
      }
    });

    // Strategy 3: Look for video tags
    $('video').each((i, element) => {
      const src = $(element).attr('src');
      if (src && this.isValidMediaUrl(src)) {
        media.push({
          type: 'video',
          url: src,
          quality: this.estimateQuality(src) + 1, // Prefer videos
          source: 'video-tag'
        });
      }
    });

    // Strategy 4: Extract from inline scripts and data
    $('script:not([type]), script[type="text/javascript"]').each((i, element) => {
      const scriptText = $(element).text();
      const urls = this.extractUrlsFromText(scriptText);
      urls.forEach(url => {
        if (this.isValidMediaUrl(url)) {
          media.push({
            type: this.getMediaType(url),
            url: url,
            quality: this.estimateQuality(url),
            source: 'inline-script'
          });
        }
      });
    });

    // Remove duplicates and sort by quality
    const uniqueMedia = this.removeDuplicates(media);
    
    // Filter out profile pictures and small images for main content
    const mainContent = uniqueMedia.filter(item => {
      return !this.isProfilePicture(item.url) && this.isMainContentSize(item);
    });

    // If we have main content, return it; otherwise return all unique media
    const result = mainContent.length > 0 ? mainContent : uniqueMedia;
    return result.sort((a, b) => b.quality - a.quality);
  }

  extractUrlsFromText(text) {
    const urls = [];
    const patterns = [
      // Direct media file patterns
      /https:\/\/[^"\s]+\.(?:jpg|jpeg|png|gif|webp|mp4|mov|avi|m4v|webm)\?[^"\s]*/gi,
      /https:\/\/[^"\s]+\.(?:jpg|jpeg|png|gif|webp|mp4|mov|avi|m4v|webm)/gi,
      // Facebook/Instagram CDN patterns
      /https:\/\/scontent[^"\s]+/gi,
      /https:\/\/[^"\s]*cdninstagram[^"\s]+/gi,
      /https:\/\/[^"\s]*fbcdn\.net[^"\s]+/gi,
      // Video-specific patterns
      /https:\/\/video[^"\s]*\.fbcdn\.net[^"\s]+/gi,
      /https:\/\/[^"\s]*video[^"\s]*\.cdninstagram[^"\s]+/gi,
      // Additional Threads/Instagram media patterns
      /"video_url":\s*"([^"]+)"/gi,
      /"playback_url":\s*"([^"]+)"/gi,
      /"dash_manifest":\s*"([^"]+)"/gi
    ];

    patterns.forEach(pattern => {
      const matches = text.match(pattern) || [];
      urls.push(...matches);
    });

    // Clean up JSON-extracted URLs
    return urls.map(url => {
      // Remove JSON quotes and escape sequences
      return url.replace(/^"video_url":\s*"|^"playback_url":\s*"|^"dash_manifest":\s*"|"$/g, '')
                .replace(/\\u[\da-fA-F]{4}/g, match => 
                  String.fromCharCode(parseInt(match.replace('\\u', ''), 16))
                ).replace(/\\/g, '');
    }).filter(url => url.startsWith('https://'));
  }

  isValidMediaUrl(url) {
    if (!url || typeof url !== 'string') return false;
    
    // Must be a secure URL
    if (!url.startsWith('https://')) return false;
    
    // Must contain media patterns
    const mediaPatterns = [
      /\.(jpg|jpeg|png|gif|webp|mp4|mov|avi)(\?|$)/i,
      /scontent/i,
      /cdninstagram/i,
      /fbcdn\.net/i
    ];
    
    if (!mediaPatterns.some(pattern => pattern.test(url))) return false;
    
    // Exclude low-quality indicators
    const excludePatterns = [
      /profile/i,
      /avatar/i,
      /thumb/i,
      /50x50/i,
      /100x100/i,
      /icon/i
    ];
    
    return !excludePatterns.some(pattern => pattern.test(url));
  }

  getMediaType(url) {
    const videoPatterns = [
      /\.(mp4|mov|avi|webm|m4v)/i,
      /video/i,
      /playback_url/i,
      /dash_manifest/i
    ];
    
    if (videoPatterns.some(pattern => pattern.test(url))) return 'video';
    return 'image';
  }

  estimateQuality(url) {
    let quality = 1;
    
    // Higher quality indicators
    if (url.includes('1080')) quality += 3;
    else if (url.includes('720')) quality += 2;
    else if (url.includes('480')) quality += 1;
    
    // Resolution indicators
    if (url.includes('_n.')) quality += 2; // Instagram normal size
    if (url.includes('_c.')) quality += 1; // Instagram medium size
    
    // Prefer larger file indicators
    if (url.includes('&oh=')) quality += 1;
    if (url.includes('quality=')) quality += 1;
    
    return quality;
  }

  isProfilePicture(url) {
    const profilePatterns = [
      /s150x150/i,
      /s100x100/i,
      /s50x50/i,
      /profile_pic/i,
      /36x36/i
    ];
    
    return profilePatterns.some(pattern => pattern.test(url));
  }

  isMainContentSize(item) {
    const width = parseInt(item.width) || 0;
    const height = parseInt(item.height) || 0;
    
    // Consider as main content if resolution is reasonable
    return width >= 400 && height >= 400;
  }

  removeDuplicates(media) {
    const seen = new Set();
    return media.filter(item => {
      const key = item.url;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  async streamMedia(mediaUrl, res) {
    try {
      console.log('🌊 Streaming media:', mediaUrl.substring(0, 100) + '...');

      const response = await axios({
        method: 'GET',
        url: mediaUrl,
        responseType: 'stream',
        timeout: 30000,
        headers: {
          'User-Agent': this.userAgent,
          'Accept': '*/*',
          'Referer': 'https://www.threads.com/'
        }
      });

      // Set appropriate headers
      res.setHeader('Content-Type', response.headers['content-type'] || 'application/octet-stream');
      
      if (response.headers['content-length']) {
        res.setHeader('Content-Length', response.headers['content-length']);
      }
      
      res.setHeader('Cache-Control', 'public, max-age=31536000');
      res.setHeader('Access-Control-Allow-Origin', '*');

      // Stream the media file
      response.data.pipe(res);

    } catch (error) {
      console.error('❌ Stream error:', error.message);
      throw error;
    }
  }
}

module.exports = new SimpleThreadsDownloader();