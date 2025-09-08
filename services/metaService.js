// Instagram/Facebook fallback service using metadownloader
const metadownloader = require('metadownloader');

class MetaService {
  async downloadMedia(url) {
    try {
      console.log('🔄 Using metadownloader for:', url.substring(0, 50) + '...');
      const result = await metadownloader(url);
      
      // Transform to our standard format
      const media = [];
      
      if (result.video && Array.isArray(result.video)) {
        result.video.forEach((video, index) => {
          media.push({
            type: 'video',
            url: video.url,
            quality: this.parseQuality(video.quality || 'hd'),
            width: video.width,
            height: video.height,
            source: 'metadownloader'
          });
        });
      }
      
      if (result.image && Array.isArray(result.image)) {
        result.image.forEach((image, index) => {
          media.push({
            type: 'image',
            url: image.url,
            quality: 3, // Default quality for images
            width: image.width,
            height: image.height,
            source: 'metadownloader'
          });
        });
      }
      
      // Sort by quality
      return media.sort((a, b) => b.quality - a.quality);
      
    } catch (error) {
      console.error('❌ Metadownloader error:', error.message);
      throw new Error(`Failed to download with metadownloader: ${error.message}`);
    }
  }

  parseQuality(qualityStr) {
    const qualityMap = {
      'hd': 4,
      'sd': 3,
      'low': 2,
      'medium': 3,
      'high': 4
    };
    
    return qualityMap[qualityStr?.toLowerCase()] || 3;
  }

  isValidUrl(url) {
    const metaPatterns = [
      /^https?:\/\/(?:www\.)?instagram\.com\//i,
      /^https?:\/\/(?:www\.)?facebook\.com\//i,
      /^https?:\/\/(?:www\.)?fb\.com\//i
    ];
    
    return metaPatterns.some(pattern => pattern.test(url));
  }
}

module.exports = new MetaService();