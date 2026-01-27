import 'dotenv/config';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!BOT_TOKEN) {
  console.error('❌ TELEGRAM_BOT_TOKEN is not set');
  process.exit(1);
}

async function checkWebhook() {
  try {
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo`);
    const data = await response.json();
    
    console.log('📊 Webhook Status:');
    console.log('================');
    console.log('URL:', data.result.url || '(not set)');
    console.log('Has custom certificate:', data.result.has_custom_certificate);
    console.log('Pending update count:', data.result.pending_update_count);
    console.log('Max connections:', data.result.max_connections);
    console.log('IP address:', data.result.ip_address || '(not set)');
    
    if (data.result.last_error_date) {
      const errorDate = new Date(data.result.last_error_date * 1000);
      console.log('\n⚠️ Last Error:');
      console.log('Date:', errorDate.toISOString());
      console.log('Message:', data.result.last_error_message);
    }
    
    if (!data.result.url) {
      console.log('\n❌ Webhook is NOT set!');
      console.log('Bot will not receive messages.');
    } else {
      console.log('\n✅ Webhook is configured');
    }
    
  } catch (error) {
    console.error('❌ Failed to check webhook:', error.message);
  }
}

checkWebhook();
