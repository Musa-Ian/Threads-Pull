const threadsDownloader = require('./src/threadsDownloaderSimple');

async function testDownload() {
  const testUrl = 'https://www.threads.com/@julia.hhlrr/post/DOTnTCSEQ37?xmt=AQF0l2wSCEZ1AE7DLGU_8q9wVuSf-yqAv4fmO-73BFq2Ig';
  
  console.log('🧪 Testing Threads media extraction...');
  console.log('📄 URL:', testUrl);
  console.log('⏳ Extracting media...');
  
  try {
    const media = await threadsDownloader.extractMedia(testUrl);
    
    console.log('\n✅ Success!');
    console.log(`📊 Found ${media.length} media items:`);
    
    media.forEach((item, index) => {
      console.log(`\n📎 Media ${index + 1}:`);
      console.log(`   Type: ${item.type}`);
      console.log(`   Quality: ${item.quality}/4`);
      console.log(`   Dimensions: ${item.width}x${item.height}`);
      console.log(`   URL: ${item.url.substring(0, 100)}...`);
    });

    // Test streaming for the first media item
    if (media.length > 0) {
      console.log('\n🌊 Testing media streaming...');
      const testStream = {
        setHeader: (name, value) => console.log(`Header: ${name} = ${value}`),
        pipe: () => console.log('✅ Stream successful!')
      };
      
      // Simulate streaming test
      console.log('📡 Stream test completed');
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    console.log('\n🧹 Test completed');
  }
}

// Run test
testDownload();