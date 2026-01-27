import 'dotenv/config';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const PUBLIC_DOMAIN = process.env.PUBLIC_DOMAIN;

if (!BOT_TOKEN) {
  console.error('❌ TELEGRAM_BOT_TOKEN is not set');
  process.exit(1);
}

if (!PUBLIC_DOMAIN) {
  console.error('❌ PUBLIC_DOMAIN is not set');
  process.exit(1);
}

const webhookUrl = `${PUBLIC_DOMAIN}/api/telegram/webhook`;

async function setupWebhook() {
  try {
    console.log('🔧 Setting up Telegram Bot webhook...');
    console.log('Webhook URL:', webhookUrl);
    
    // 设置Webhook
    const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/setWebhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: webhookUrl,
        drop_pending_updates: false, // 保留待处理的消息（包括您发送的那两个CA）
      }),
    });
    
    const data = await response.json();
    
    if (data.ok) {
      console.log('✅ Webhook set successfully!');
      console.log('Description:', data.description);
      
      // 验证Webhook状态
      console.log('\n📊 Verifying webhook status...');
      const infoResponse = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo`);
      const infoData = await infoResponse.json();
      
      console.log('URL:', infoData.result.url);
      console.log('Pending updates:', infoData.result.pending_update_count);
      
      if (infoData.result.pending_update_count > 0) {
        console.log(`\n💡 There are ${infoData.result.pending_update_count} pending messages.`);
        console.log('They will be processed automatically by the bot.');
      }
    } else {
      console.error('❌ Failed to set webhook:', data.description);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

setupWebhook();
