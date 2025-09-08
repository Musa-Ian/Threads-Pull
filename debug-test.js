const axios = require('axios');
const cheerio = require('cheerio');

async function debugThreadsPage() {
  const url = 'https://www.threads.com/@770gs/post/DOTsclwiKE7';
  console.log('🔍 Debugging Threads page for video content...');
  
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
      }
    });
    
    const html = response.data;
    console.log(`📄 HTML length: ${html.length}`);
    
    // Look for video-related patterns in the HTML
    const videoPatterns = [
      /video/gi,
      /\.mp4/gi,
      /playback/gi,
      /dash_manifest/gi,
      /video_url/gi
    ];
    
    console.log('\n🎥 Video-related content found:');
    videoPatterns.forEach((pattern, i) => {
      const matches = html.match(pattern) || [];
      console.log(`  Pattern ${i + 1} (${pattern}): ${matches.length} matches`);
      if (matches.length > 0 && matches.length < 10) {
        console.log(`    Sample: ${matches.slice(0, 3).join(', ')}`);
      }
    });
    
    // Look for script tags with JSON data
    const $ = cheerio.load(html);
    let jsonDataCount = 0;
    $('script[type*="json"], script:not([src])').each((i, element) => {
      const text = $(element).text();
      if (text.includes('video') || text.includes('mp4') || text.includes('playback')) {
        jsonDataCount++;
        if (jsonDataCount <= 2) {
          console.log(`\n📜 Script ${i} contains video references (${text.length} chars)`);
          const videoRefs = text.match(/[^"\s]*video[^"\s]*/gi) || [];
          console.log(`  Video references: ${videoRefs.slice(0, 5).join(', ')}`);
        }
      }
    });
    
    console.log(`\n📊 Total scripts with video references: ${jsonDataCount}`);
    
    // Look for source tags and video elements
    const sources = $('source').length;
    const videos = $('video').length;
    console.log(`\n🎬 HTML video elements: ${videos} <video>, ${sources} <source>`);
    
    if (videos > 0) {
      $('video').each((i, el) => {
        console.log(`  Video ${i + 1}: src="${$(el).attr('src')}", poster="${$(el).attr('poster')}"`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

debugThreadsPage();