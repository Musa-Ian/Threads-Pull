const puppeteer = require('puppeteer');
const axios = require('axios');

class ThreadsDownloader {
  constructor() {
    this.browser = null;
  }

  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=site-per-process'
        ],
        timeout: 60000
      });
    }
    return this.browser;
  }

  async extractMedia(threadsUrl) {
    const browser = await this.initBrowser();
    const page = await browser.newPage();
    
    try {
      // Set user agent to mimic real browser
      await page.setUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
      );

      // Parse post ID from URL
      const postId = this.extractPostId(threadsUrl);
      if (!postId) {
        throw new Error('Invalid Threads URL format');
      }

      // Navigate to the Threads post
      await page.goto(threadsUrl, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });

      // Wait for content to load
      await page.waitForTimeout(3000);

      // Extract media using multiple strategies
      const media = await this.extractMediaFromPage(page, postId);
      
      return media;

    } finally {
      await page.close();
    }
  }

  extractPostId(url) {
    // Extract post ID from Threads URL patterns
    // https://www.threads.com/@username/post/ABC123
    const patterns = [
      /threads\.com\/(@[^\/]+\/post\/([^\/\?&]+))/i,
      /threads\.net\/(@[^\/]+\/post\/([^\/\?&]+))/i,
      /threads\.com\/(t\/([^\/\?&]+))/i,
      /threads\.net\/(t\/([^\/\?&]+))/i
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[2]; // Return the post ID part
      }
    }
    return null;
  }

  async extractMediaFromPage(page, postId) {
    const media = [];

    try {
      // Strategy 1: Look for images
      const images = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img'));
        return imgs
          .filter(img => {
            const src = img.src || img.dataset.src;
            return src && (
              src.includes('scontent') || 
              src.includes('cdninstagram') ||
              src.includes('fbcdn.net')
            ) && !src.includes('profile');
          })
          .map(img => ({
            src: img.src || img.dataset.src,
            alt: img.alt,
            width: img.naturalWidth,
            height: img.naturalHeight
          }));
      });

      // Strategy 2: Look for videos
      const videos = await page.evaluate(() => {
        const vids = Array.from(document.querySelectorAll('video'));
        return vids.map(video => ({
          src: video.src,
          poster: video.poster,
          width: video.videoWidth,
          height: video.videoHeight
        })).filter(v => v.src);
      });

      // Strategy 3: Look for JSON-LD data or meta properties
      const jsonData = await page.evaluate(() => {
        try {
          // Look for embedded JSON data
          const scripts = Array.from(document.querySelectorAll('script[type="application/json"]'));
          for (const script of scripts) {
            const data = JSON.parse(script.textContent);
            if (data && data.require) {
              // Parse Facebook/Meta's require() data structure
              return this.parseMetaData(data);
            }
          }
        } catch (e) {
          // Ignore parsing errors
        }
        return null;
      });

      // Process and prioritize highest quality media
      for (const img of images) {
        if (this.isHighQualityImage(img)) {
          media.push({
            type: 'image',
            url: img.src,
            width: img.width,
            height: img.height,
            quality: this.calculateQuality(img)
          });
        }
      }

      for (const video of videos) {
        media.push({
          type: 'video',
          url: video.src,
          poster: video.poster,
          width: video.width,
          height: video.height,
          quality: this.calculateVideoQuality(video)
        });
      }

      // Sort by quality (highest first)
      media.sort((a, b) => b.quality - a.quality);

      return media;

    } catch (error) {
      console.error('Error extracting media:', error);
      return [];
    }
  }

  isHighQualityImage(img) {
    const minWidth = 200;
    const minHeight = 200;
    const excludePatterns = [
      'profile',
      'avatar',
      'icon',
      '50x50',
      '100x100',
      'thumb'
    ];

    if (img.width < minWidth || img.height < minHeight) {
      return false;
    }

    return !excludePatterns.some(pattern => 
      img.src.toLowerCase().includes(pattern)
    );
  }

  calculateQuality(media) {
    const width = media.width || 0;
    const height = media.height || 0;
    const pixels = width * height;
    
    // Prioritize by resolution
    if (pixels >= 1920 * 1080) return 4; // HD+
    if (pixels >= 1280 * 720) return 3;  // HD
    if (pixels >= 640 * 480) return 2;   // SD
    if (pixels >= 320 * 240) return 1;   // Low
    return 0; // Very low
  }

  calculateVideoQuality(video) {
    // Videos generally preferred over images for mixed content
    return this.calculateQuality(video) + 1;
  }

  async streamMedia(mediaUrl, res) {
    try {
      const response = await axios({
        method: 'GET',
        url: mediaUrl,
        responseType: 'stream',
        headers: {
          'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15'
        }
      });

      // Set appropriate headers
      res.setHeader('Content-Type', response.headers['content-type'] || 'application/octet-stream');
      res.setHeader('Content-Length', response.headers['content-length']);
      res.setHeader('Cache-Control', 'public, max-age=31536000');

      // Stream the media file
      response.data.pipe(res);

    } catch (error) {
      console.error('Error streaming media:', error);
      throw error;
    }
  }

  parseMetaData(requireData) {
    // Parse Facebook's complex require() data structure
    // This is where the high-quality media URLs are typically stored
    try {
      if (requireData.require && Array.isArray(requireData.require)) {
        for (const module of requireData.require) {
          if (Array.isArray(module) && module[3] && module[3].data) {
            // Look for media data in the module
            const data = JSON.stringify(module[3]);
            const mediaUrls = this.extractUrlsFromJsonString(data);
            return mediaUrls;
          }
        }
      }
    } catch (e) {
      console.error('Error parsing meta data:', e);
    }
    return [];
  }

  extractUrlsFromJsonString(jsonString) {
    const urls = [];
    const patterns = [
      /https:\/\/[^"'\s]+\.(?:jpg|jpeg|png|gif|webp|mp4|mov|avi)/gi,
      /https:\/\/scontent[^"'\s]+/gi,
      /https:\/\/[^"'\s]*cdninstagram[^"'\s]+/gi
    ];

    for (const pattern of patterns) {
      const matches = jsonString.match(pattern) || [];
      urls.push(...matches);
    }

    return [...new Set(urls)]; // Remove duplicates
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

module.exports = new ThreadsDownloader();