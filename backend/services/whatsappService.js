const pool = require('../db/pool');

/**
 * Format phone number: ensure country code is present and formatted cleanly
 */
function cleanPhoneNumber(phone) {
  if (!phone) return '';
  let cleaned = phone.trim().replace(/[^0-9+]/g, '');
  return cleaned;
}

/**
 * Fetch WhatsApp configuration from database
 */
async function getWhatsAppConfig() {
  const result = await pool.query('SELECT * FROM whatsapp_settings LIMIT 1');
  return result.rows[0] || null;
}

/**
 * Low-level dispatch message to a single recipient using the selected provider
 */
async function dispatchWhatsAppMessage({
  provider,
  accountId,
  authToken,
  senderPhone,
  recipient,
  templateName,
  webhookUrl,
  text,
  templateParams = {}
}) {
  const cleanPhone = cleanPhoneNumber(recipient);
  if (!cleanPhone) {
    throw new Error('Invalid or empty recipient phone number');
  }

  let responseData = null;
  let success = false;
  let errorMsg = null;

  try {
    switch (provider) {
      case 'ultramsg': {
        // UltraMsg API
        if (!accountId || !authToken) throw new Error('UltraMsg Instance ID and Token are required');
        const url = `https://api.ultramsg.com/${accountId}/messages/chat`;
        const bodyParams = new URLSearchParams({
          token: authToken,
          to: cleanPhone,
          body: text
        });

        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: bodyParams.toString()
        });
        responseData = await res.json().catch(() => ({}));
        if (!res.ok || responseData.error) {
          throw new Error(responseData.error || `UltraMsg returned status ${res.status}`);
        }
        success = true;
        break;
      }

      case 'twilio': {
        // Twilio Programmable Messaging API for WhatsApp
        if (!accountId || !authToken || !senderPhone) {
          throw new Error('Twilio Account SID, Auth Token, and Sender Phone are required');
        }
        const fromNumber = senderPhone.startsWith('whatsapp:') ? senderPhone : `whatsapp:${senderPhone}`;
        const toNumber = cleanPhone.startsWith('whatsapp:') ? cleanPhone : `whatsapp:${cleanPhone}`;
        const url = `https://api.twilio.com/2010-04-01/Accounts/${accountId}/Messages.json`;

        const authHeader = 'Basic ' + Buffer.from(`${accountId}:${authToken}`).toString('base64');
        const bodyParams = new URLSearchParams({
          From: fromNumber,
          To: toNumber,
          Body: text
        });

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: bodyParams.toString()
        });
        responseData = await res.json().catch(() => ({}));
        if (!res.ok || responseData.error_message) {
          throw new Error(responseData.error_message || `Twilio returned status ${res.status}`);
        }
        success = true;
        break;
      }

      case 'meta': {
        // Meta WhatsApp Business Cloud API
        if (!accountId || !authToken) {
          throw new Error('Meta Phone Number ID and Access Token are required');
        }
        const url = `https://graph.facebook.com/v20.0/${accountId}/messages`;
        const toClean = cleanPhone.replace('+', '');

        let payload;
        if (templateName && templateName.trim()) {
          payload = {
            messaging_product: 'whatsapp',
            to: toClean,
            type: 'template',
            template: {
              name: templateName.trim(),
              language: { code: 'en' },
              components: [
                {
                  type: 'body',
                  parameters: [
                    { type: 'text', text: (templateParams?.var1 || text).substring(0, 1024) }
                  ]
                }
              ]
            }
          };
        } else {
          payload = {
            messaging_product: 'whatsapp',
            to: toClean,
            type: 'text',
            text: { body: text }
          };
        }

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        responseData = await res.json().catch(() => ({}));
        if (!res.ok || responseData.error) {
          throw new Error(responseData.error?.message || `Meta Cloud API returned status ${res.status}`);
        }
        success = true;
        break;
      }

      case 'callmebot': {
        // CallMeBot Simple Gateway
        if (!authToken) throw new Error('CallMeBot API Key is required');
        const encodedText = encodeURIComponent(text);
        const url = `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${encodedText}&apikey=${authToken}`;

        const res = await fetch(url, { method: 'GET' });
        const resText = await res.text();
        if (!res.ok || resText.toLowerCase().includes('error')) {
          throw new Error(resText || `CallMeBot returned status ${res.status}`);
        }
        success = true;
        break;
      }

      case 'webhook': {
        // Generic Webhook / Custom REST API
        if (!webhookUrl) throw new Error('Webhook URL is required');
        const headers = { 'Content-Type': 'application/json' };
        if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            to: cleanPhone,
            message: text,
            timestamp: new Date().toISOString()
          })
        });
        if (!res.ok) {
          throw new Error(`Webhook returned status ${res.status}`);
        }
        success = true;
        break;
      }

      case 'tryowbot': {
        // TryowBOT WhatsApp API (https://webapi.tryowbot.com/v1/send)
        if (!accountId || !authToken) {
          throw new Error('TryowBOT API ID (App ID) and API Key are required');
        }
        const endpoint = (webhookUrl && webhookUrl.trim()) ? webhookUrl.trim() : 'https://webapi.tryowbot.com/v1/send';
        
        // Extract numeric digits
        let numOnly = cleanPhone.replace(/[^0-9]/g, '');
        let targetPhone = numOnly;
        if (numOnly.length === 10) {
          targetPhone = '91' + numOnly;
        }

        const apiname = (templateName && templateName.trim()) || 'tempsense_alert';

        const payload = {
          appid: accountId.trim(),
          apikey: authToken.trim(),
          apiname: apiname,
          to: targetPhone,
          parameters: {
            body: {
              var1: templateParams?.var1 || text,
              var2: templateParams?.var2 || '',
              var3: templateParams?.var3 || '',
              var4: templateParams?.var4 || '',
              var5: templateParams?.var5 || '',
              varMessage: text
            }
          }
        };

        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        responseData = await res.json().catch(() => ({}));
        if (!res.ok || (responseData && responseData.data && responseData.data.error === true)) {
          const errMsg = responseData.message || responseData.data?.message || `TryowBOT returned status ${res.status}`;
          throw new Error(errMsg);
        }
        success = true;
        break;
      }

      default:
        throw new Error(`Unsupported WhatsApp provider: ${provider}`);
    }

    // Log success
    await pool.query(
      'INSERT INTO whatsapp_logs (recipient, message, provider, status, sent_at) VALUES ($1, $2, $3, $4, NOW())',
      [cleanPhone, text.substring(0, 500), provider, 'success']
    ).catch(e => console.error('[WHATSAPP LOG ERROR]', e.message));

    return { success: true, response: responseData };
  } catch (err) {
    errorMsg = err.message;
    console.error(`[WHATSAPP ERROR] Failed sending to ${cleanPhone} via ${provider}:`, errorMsg);

    // Log failure
    await pool.query(
      'INSERT INTO whatsapp_logs (recipient, message, provider, status, error_message, sent_at) VALUES ($1, $2, $3, $4, $5, NOW())',
      [cleanPhone, text.substring(0, 500), provider, 'failure', errorMsg]
    ).catch(e => console.error('[WHATSAPP LOG ERROR]', e.message));

    throw err;
  }
}

/**
 * Send automated WhatsApp alert for threshold breach
 */
async function sendWhatsAppAlert({ nodeName, siteName, roomName, deviceId, breaches, nodeId }) {
  try {
    const config = await getWhatsAppConfig();
    if (!config || !config.enabled) {
      return { success: false, reason: 'WhatsApp alerts disabled' };
    }

    if (!config.recipients || !config.recipients.trim()) {
      console.warn('[WHATSAPP] WhatsApp alerts enabled but no recipient phone numbers configured');
      return { success: false, reason: 'No recipients configured' };
    }

    const recipients = config.recipients
      .split(/[,;\n]+/)
      .map(r => r.trim())
      .filter(r => r.length > 0);

    if (recipients.length === 0) return { success: false, reason: 'No valid recipients' };

    const timeStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    const breachList = breaches.map(b => `• ${b}`).join('\n');

    const alertMessage = [
      `🚨 *TEMPSENSE THRESHOLD ALERT*`,
      ``,
      `📍 *Site:* ${siteName}`,
      `🚪 *Room:* ${roomName}`,
      `📡 *Node:* ${nodeName} (ID: ${deviceId})`,
      `⏰ *Time:* ${timeStr}`,
      ``,
      `⚠️ *Breached Parameters:*`,
      `${breachList}`,
      ``,
      `_This is an automated alert from TEMPSENSE Cold Chain Monitoring._`
    ].join('\n');

    console.log(`[WHATSAPP] Sending alert to ${recipients.length} recipient(s)...`);

    const results = [];
    for (const recipient of recipients) {
      try {
        await dispatchWhatsAppMessage({
          provider: config.provider,
          accountId: config.account_id,
          authToken: config.auth_token,
          senderPhone: config.sender_phone,
          recipient,
          templateName: config.template_name,
          webhookUrl: config.webhook_url,
          text: alertMessage,
          templateParams: {
            var1: alertMessage,
            var2: siteName,
            var3: roomName,
            var4: `${nodeName} (ID: ${deviceId})`,
            var5: timeStr,
            var6: breachList
          }
        });
        results.push({ recipient, success: true });
        console.log(`[WHATSAPP] Sent alert to ${recipient}`);
      } catch (err) {
        results.push({ recipient, success: false, error: err.message });
      }
    }

    return { success: true, results };
  } catch (err) {
    console.error('[WHATSAPP] Engine error:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Send a test WhatsApp message to verify configuration
 */
async function sendTestWhatsAppMessage({
  provider,
  accountId,
  authToken,
  senderPhone,
  recipient,
  templateName,
  webhookUrl
}) {
  const timeStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const testMessage = [
    `✅ *TEMPSENSE WhatsApp Alert Test*`,
    ``,
    `Configuration verification successful!`,
    `📡 *Provider:* ${provider.toUpperCase()}`,
    `⏰ *Timestamp:* ${timeStr}`,
    ``,
    `Your TEMPSENSE monitoring platform is now ready to dispatch real-time threshold breach notifications directly to WhatsApp.`
  ].join('\n');

  return await dispatchWhatsAppMessage({
    provider,
    accountId,
    authToken,
    senderPhone,
    recipient,
    templateName,
    webhookUrl,
    text: testMessage
  });
}

module.exports = {
  getWhatsAppConfig,
  dispatchWhatsAppMessage,
  sendWhatsAppAlert,
  sendTestWhatsAppMessage
};
