const os = require('os');

let mdns = null;

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    // Skip virtual/internal interfaces
    if (name.toLowerCase().includes('veth') || name.toLowerCase().includes('virtual') || name.toLowerCase().includes('wsl')) continue;
    
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

function startMDNS() {
  try {
    const multicastDns = require('multicast-dns');
    mdns = multicastDns();

    mdns.on('error', (err) => {
      console.warn('[mDNS] Warning (non-fatal):', err.message);
    });

    const ip = getLocalIp();
    
    mdns.on('query', (query) => {
      try {
        const isTempsense = query.questions && query.questions.some(q => 
          q.name && q.name.toLowerCase() === 'tempsense.local' && (q.type === 'A' || q.type === 'ANY')
        );
        
        if (isTempsense) {
          mdns.respond({
            answers: [{
              name: 'tempsense.local',
              type: 'A',
              ttl: 300,
              data: ip
            }]
          });
        }
      } catch (qErr) {
        // Silently ignore malformed query
      }
    });
    
    console.log(`[mDNS] Broadcasting tempsense.local -> ${ip}`);
  } catch (err) {
    console.warn('[mDNS] Could not initialize mDNS broadcaster (non-fatal):', err.message);
  }
}

module.exports = { startMDNS };
