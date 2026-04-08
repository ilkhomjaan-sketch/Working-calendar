// =============================================
// PAGE 5: IJTIMOIY TARMOQLAR (Social Dashboard)
// =============================================

import { Store } from '../store.js';
import { showModal, closeModal, showToast } from '../components/modal.js';

const socialPlatforms = [
  { 
    id: 'instagram', label: 'Instagram', icon: '📸', color: '#E4405F',
    gradient: 'linear-gradient(135deg, #833AB4, #E4405F, #FCAF45)',
    metrics: ['followers', 'likes', 'views', 'posts'],
    url: 'https://instagram.com/'
  },
  { 
    id: 'linkedin', label: 'LinkedIn', icon: '💼', color: '#0077B5',
    gradient: 'linear-gradient(135deg, #0077B5, #00A0DC)',
    metrics: ['connections', 'likes', 'views', 'posts'],
    url: 'https://www.linkedin.com/in/abdusattor-ergashev-b13377a5/'
  },
  { 
    id: 'telegram', label: 'Telegram', icon: '✈️', color: '#26A5E4',
    gradient: 'linear-gradient(135deg, #26A5E4, #0088CC)',
    metrics: ['subscribers', 'views', 'posts'],
    url: 'https://t.me/abdusattor_ergashev'
  },
  { 
    id: 'youtube', label: 'YouTube', icon: '▶️', color: '#FF0000',
    gradient: 'linear-gradient(135deg, #FF0000, #CC0000)',
    metrics: ['subscribers', 'views', 'shorts', 'longVideos', 'monetization'],
    url: 'https://youtube.com/@abdusattor.ergashev'
  },
];

const metricLabels = {
  followers: 'Kuzatuvchilar',
  likes: 'Layklar',
  views: "Ko'rishlar",
  posts: 'Postlar',
  connections: "Bog'lanishlar",
  subscribers: 'Obunachilar',
  videos: 'Videolar',
  shorts: 'Shorts',
  longVideos: 'Long Video',
  monetization: 'Monetizatsiya (Tax.)'
};

export async function renderSocial(container) {
  // 1. Fetch global config from server first
  try {
    const configRes = await fetch('http://localhost:3001/api/config/social');
    const globalConfig = await configRes.json();
    Object.keys(globalConfig).forEach(key => {
      Store.set(key, globalConfig[key]);
    });
  } catch (err) {
    console.warn('Global config sync error:', err);
  }

  const stats = Store.get(Store.KEYS.SOCIAL_STATS) || {};

  container.innerHTML = `
    <div class="page-header">
      <div class="page-title-area">
        <h1 class="page-title">📊 Ijtimoiy Tarmoqlar</h1>
        <p class="page-subtitle">Barcha platformalar statistikasi bir joyda</p>
    <div class="grid-2" id="social-cards">
      ${socialPlatforms.map(platform => {
        const data = stats[platform.id] || {};
        return `
          <div class="glass-card social-card" data-platform="${platform.id}" style="cursor: pointer; position: relative; overflow: hidden;">
            <div style="position: absolute; top: 0; left: 0; right: 0; height: 4px; background: ${platform.gradient};"></div>
            
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-lg);">
              <div style="display: flex; align-items: center; gap: var(--space-md);">
                <div style="width: 48px; height: 48px; border-radius: var(--radius-md); background: ${platform.gradient}; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">${platform.icon}</div>
                <div>
                  <div style="display: flex; align-items: center; gap: 6px;">
                    <div style="font-weight: 700; font-size: var(--font-lg);">${platform.label}</div>
                    ${data.isVerified ? '<span style="background: var(--success); color: white; font-size: 8px; padding: 2px 6px; border-radius: 10px; font-weight: 900;">✓ TASDIQLANGAN</span>' : ''}
                  </div>
                  <div class="text-xs" style="color: ${platform.color}; opacity: 0.8; font-weight: 500;">
                    ${platform.id === 'linkedin' && data.userName ? `🧔 ${data.userName}` : (data.updatedAt ? `Oxirgi sinxron: ${data.updatedAt.split('T')[0]}` : 'Ma\'lumot kiritilmagan')}
                  </div>
                </div>
              </div>
              <div style="display: flex; gap: var(--space-xs);">
                ${platform.url ? `<a href="${platform.url}" target="_blank" class="btn btn-ghost btn-sm" title="Profilga o'tish" style="text-decoration: none;">🔗</a>` : ''}
                <button class="btn btn-ghost btn-sm sync-social-btn" data-platform="${platform.id}" title="Sync">🔄</button>
                <button class="btn btn-ghost btn-sm settings-social-btn" data-platform="${platform.id}" title="Settings">⚙️</button>
                <button class="btn btn-ghost btn-sm edit-social-btn" data-platform="${platform.id}" title="Edit">✏️</button>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(${platform.metrics.length > 3 ? 4 : 3}, 1fr); gap: var(--space-md);">
              ${platform.metrics.map(metric => `
                <div style="text-align: center;">
                  <div style="font-size: var(--font-xl); font-weight: 800; color: ${platform.color}; display: flex; align-items: center; justify-content: center; gap: 4px;">
                    ${(platform.id === 'linkedin' || platform.id === 'instagram') && metric === (platform.id === 'linkedin' ? 'connections' : 'followers') && data.userPhoto ? `<img src="${data.userPhoto}" style="width: 24px; height: 24px; border-radius: 50%; border: 1px solid ${platform.color}; object-fit: cover;"/>` : ''}
                    ${formatNumber(data[metric] || 0)}
                  </div>
                  <div class="text-xs text-secondary">${metricLabels[metric]}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- History Chart Placeholder -->
    <div class="glass-card" style="margin-top: var(--space-2xl);">
      <div class="glass-card-header">
        <h3 class="glass-card-title">📈 O'sish dinamikasi</h3>
      </div>
      <div style="position: relative; height: 300px;">
        <canvas id="social-chart"></canvas>
      </div>
    </div>
  `;

  // YouTube API sozlamalarini avtomatik boshlash
  if (!Store.get('social_config_youtube') || !Store.get('social_config_youtube').apiKey) {
    Store.set('social_config_youtube', {
      apiKey: 'AIzaSyD8BJ1VgXU-jI70TWCqR8QmekOK1tMAECE',
      channelId: 'UCaGOS20sNuDG0sRyYn5XERw'
    });
  }

  // Bind buttons
  container.querySelectorAll('.edit-social-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      showSocialEditModal(btn.dataset.platform);
    });
  });

  container.querySelectorAll('.settings-social-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      showSocialSettingsModal(btn.dataset.platform);
    });
  });

  container.querySelectorAll('.sync-social-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleSocialSync(btn.dataset.platform);
    });
  });

  // Render chart
  renderSocialChart();

  // YouTube avtomatik sinxronlash (sahifa ochilganda)
  const ytConfig = Store.get('social_config_youtube');
  if (ytConfig && ytConfig.apiKey && ytConfig.channelId) {
    const ytStats = stats.youtube || {};
    // Agar ma'lumot eskirgan bo'lsa yoki bo'sh bo'lsa — avtomatik yangilash
    const lastUpdate = ytStats.updatedAt ? new Date(ytStats.updatedAt) : null;
    const isStale = !lastUpdate || (Date.now() - lastUpdate.getTime() > 5 * 60 * 1000); // 5 daqiqadan eski
    if (isStale || !ytStats.subscribers) {
      handleSocialSync('youtube');
    }
  }
}

export function showSocialSettingsModal(platformId) {
  const platform = socialPlatforms.find(p => p.id === platformId);
  const config = Store.get(`social_config_${platformId}`) || {};

  let body = '';
  if (platformId === 'youtube') {
    body = `
      <div class="form-group">
        <label class="form-label">Google API Key</label>
        <input type="password" class="form-input config-input" data-key="apiKey" value="${config.apiKey || ''}" placeholder="AIza..." />
      </div>
      <div class="form-group">
        <label class="form-label">YouTube Channel ID</label>
        <input type="text" class="form-input config-input" data-key="channelId" value="${config.channelId || ''}" placeholder="UC..." />
      </div>
    `;
  } else if (platformId === 'instagram') {
    body = `
      <div class="form-group">
        <label class="form-label">Instagram Profil (Username)</label>
        <input type="text" class="form-input config-input" data-key="username" value="${config.username || ''}" placeholder="@username" />
        <p class="text-xs text-secondary mt-1">Profilingiz "Public" (ochiq) bo'lishi shart.</p>
      </div>
    `;
  } else if (platformId === 'linkedin') {
    body = `
      <div style="text-align: center; margin-bottom: var(--space-lg); padding: var(--space-md); background: rgba(0,119,181,0.1); border-radius: var(--radius-md);">
        <p class="text-sm mb-2">LinkedIn profilingizni xavfsiz bog'lash uchun quyidagi tugmani bosing:</p>
        <button class="btn btn-primary w-full" id="linkedin-connect-btn" style="background: #0077B5;">🔗 LinkedIn-ni ulash</button>
      </div>
      <div class="form-group">
        <label class="form-label">LinkedIn Access Token (Avtomatik olinadi)</label>
        <input type="password" class="form-input config-input" id="li-access-token" data-key="accessToken" value="${config.accessToken || ''}" readonly />
      </div>
      <div class="form-group">
        <label class="form-label">Person ID / Org ID (URN)</label>
        <input type="text" class="form-input config-input" data-key="orgId" value="${config.orgId || 'me'}" placeholder="'me' yoki tashkilot ID" />
      </div>
    `;
  } else {
    body = `<p class="text-secondary text-sm">Bu platforma uchun avtomatik ulash tez orada qo'shiladi.</p>`;
  }

  const footer = `
    <button class="btn btn-ghost" id="config-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="config-save">💾 Saqlash</button>
  `;

  const overlay = showModal({
    title: `${platform.icon} ${platform.label} Sozlamalari`,
    body,
    footer,
    width: 420
  });

  overlay.querySelector('#config-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#config-save').addEventListener('click', async () => {
    const newConfig = {};
    overlay.querySelectorAll('.config-input').forEach(input => {
      newConfig[input.dataset.key] = input.value;
    });
    
    // Save locally
    Store.set(`social_config_${platformId}`, newConfig);
    
    // Save to server
    try {
      await fetch('http://localhost:3001/api/config/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [`social_config_${platformId}`]: newConfig })
      });
      showToast({ type: 'success', title: 'Sozlamalar markaziy serverga saqlandi!' });
    } catch (err) {
      showToast({ type: 'warning', title: 'Mahalliy saqlandi, serverga ulanib bo\'lmadi.' });
    }

    closeModal();
    renderSocial(container); // Re-render to show changes
  });

  // LinkedIn Connect logic
  if (platformId === 'linkedin') {
    const connectBtn = overlay.querySelector('#linkedin-connect-btn');
    connectBtn.addEventListener('click', () => {
      const width = 600, height = 600;
      const left = (window.innerWidth / 2) - (width / 2);
      const top = (window.innerHeight / 2) - (height / 2);
      
      const authWindow = window.open(
        'http://localhost:3001/api/auth/linkedin',
        'LinkedIn Auth',
        `width=${width},height=${height},top=${top},left=${left}`
      );

      const messageListener = async (event) => {
        if (event.origin !== 'http://localhost:3001') return;
        
        if (event.data.type === 'linkedin_auth_success') {
          const configKey = `social_config_linkedin`;
          const currentConfig = Store.get(configKey) || {};
          const newConfig = { ...currentConfig, accessToken: event.data.accessToken, orgId: currentConfig.orgId || 'me' };
          
          Store.set(configKey, newConfig);
          
          // Sync with server immediately
          await fetch('http://localhost:3001/api/config/social', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ [configKey]: newConfig })
          });

          const tokenInput = overlay.querySelector('#li-access-token');
          if (tokenInput) {
            tokenInput.value = event.data.accessToken;
            showToast({ type: 'success', title: 'LinkedIn markaziy serverga ulandi!' });
          }
          window.removeEventListener('message', messageListener);
        } else if (event.data.type === 'linkedin_error') {
          showToast({ type: 'danger', title: 'Xatolik: ' + event.data.error });
          window.removeEventListener('message', messageListener);
        }
      };

      window.addEventListener('message', messageListener);
    });
  }
}

async function handleSocialSync(platformId) {
  // YouTube uchun to'g'ridan-to'g'ri API chaqirish
  if (platformId === 'youtube') {
    const config = Store.get(`social_config_${platformId}`);
    if (!config || !config.apiKey || !config.channelId) {
      showToast({ type: 'warning', title: 'Avval sozlamalarni kiriting!' });
      showSocialSettingsModal(platformId);
      return;
    }

    showToast({ type: 'info', title: 'YouTube ma\'lumotlari tortilmoqda...' });

    try {
      // 1. Kanal statistikasi
      const channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics,contentDetails&id=${config.channelId}&key=${config.apiKey}`;
      const channelRes = await fetch(channelUrl);
      const channelData = await channelRes.json();

      if (!channelData.items || channelData.items.length === 0) {
        throw new Error('Kanal topilmadi');
      }

      const ytStats = channelData.items[0].statistics;
      const uploadsPlaylistId = channelData.items[0].contentDetails?.relatedPlaylists?.uploads;

      // 2. Videolarni olish (Shorts va Long ajratish)
      let shorts = 0, longVideos = 0;

      if (uploadsPlaylistId) {
        // Barcha videolarning ID larini olish
        const playlistUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${uploadsPlaylistId}&maxResults=50&key=${config.apiKey}`;
        const playlistRes = await fetch(playlistUrl);
        const playlistData = await playlistRes.json();

        if (playlistData.items && playlistData.items.length > 0) {
          const videoIds = playlistData.items.map(item => item.contentDetails.videoId).join(',');

          // Har bir videoning davomiyligini tekshirish
          const videosUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${videoIds}&key=${config.apiKey}`;
          const videosRes = await fetch(videosUrl);
          const videosData = await videosRes.json();

          if (videosData.items) {
            videosData.items.forEach(video => {
              const duration = video.contentDetails.duration; // ISO 8601 format: PT1M30S
              const totalSeconds = parseDuration(duration);
              // YouTube-da ba'zan 60.1 sekundlik videolarni ham Short deb hisoblaydi
              if (totalSeconds <= 62) {
                shorts++;
              } else {
                longVideos++;
              }
            });
          }
        }
      }

      const stats = Store.get(Store.KEYS.SOCIAL_STATS) || {};

      stats.youtube = {
        subscribers: parseInt(ytStats.subscriberCount),
        views: parseInt(ytStats.viewCount),
        shorts: shorts,
        longVideos: longVideos,
        monetization: '$' + (parseInt(ytStats.viewCount) / 1000 * 0.50).toFixed(2), // Real RPM $0.50 (Estimate)
        updatedAt: new Date().toISOString(),
        isVerified: true,
        channelId: config.channelId
      };

      Store.set(Store.KEYS.SOCIAL_STATS, stats);

      // Tarixga saqlash
      const historyKey = `social_history_youtube`;
      const history = Store.getCollection(historyKey);
      history.push({ ...stats.youtube, date: new Date().toISOString().split('T')[0] });
      Store.set(historyKey, history.slice(-30));

      showToast({ type: 'success', title: `YouTube yangilandi! ${formatNumber(parseInt(ytStats.subscriberCount))} obunachi` });
      renderSocial(document.getElementById('main-content'));
    } catch (err) {
      console.error('YouTube sync xatosi:', err);
      showToast({ type: 'danger', title: 'YouTube xatosi: ' + err.message });
    }
    return;
  }

  // Boshqa platformalar uchun (Instagram, LinkedIn) — server proxy
  const config = Store.get(`social_config_${platformId}`);
  if (!config || Object.values(config).some(v => !v)) {
    showToast({ type: 'warning', title: 'Avval sozlamalarni kiriting!' });
    showSocialSettingsModal(platformId);
    return;
  }

  showToast({ type: 'info', title: 'Ma\'lumotlar tortilmoqda...' });
  
  try {
    let url = `http://localhost:3001/api/social/${platformId}?`;
    Object.entries(config).forEach(([k, v]) => url += `${k}=${encodeURIComponent(v)}&`);
    
    const response = await fetch(url.slice(0, -1));
    const result = await response.json();

    if (result.success) {
      const stats = Store.get(Store.KEYS.SOCIAL_STATS) || {};
      const platformStats = stats[platformId] || {};
      
      const mappedStats = { 
        ...platformStats,
        updatedAt: new Date().toISOString() 
      };

      if (platformId === 'instagram') {
        mappedStats.followers = result.stats.followers;
        mappedStats.posts = result.stats.posts;
        mappedStats.userName = result.stats.name || result.stats.username;
        mappedStats.userPhoto = result.stats.photo;
        mappedStats.status = 'Faol (RapidAPI)';
      } else if (platformId === 'linkedin') {
        mappedStats.connections = result.stats.followers;
        mappedStats.userName = result.stats.user?.name;
        mappedStats.userPhoto = result.stats.user?.photo;
        mappedStats.status = 'Ulangan';
      }

      stats[platformId] = mappedStats;
      Store.set(Store.KEYS.SOCIAL_STATS, stats);
      
      const historyKey = `social_history_${platformId}`;
      const history = Store.getCollection(historyKey);
      history.push({ ...mappedStats, date: new Date().toISOString().split('T')[0] });
      Store.set(historyKey, history.slice(-30));

      showToast({ type: 'success', title: 'Ma\'lumotlar yangilandi!' });
      renderSocial(document.getElementById('main-content'));
    } else {
      throw new Error(result.error || 'Noma\'lum xatolik');
    }
  } catch (err) {
    console.error('Sync xatosi:', err);
    showToast({ type: 'danger', title: 'Sinxronlashda xatolik: ' + err.message });
  }
}

export function showSocialEditModal(platformId) {
  const platform = socialPlatforms.find(p => p.id === platformId);
  const stats = Store.get(Store.KEYS.SOCIAL_STATS) || {};
  const data = stats[platformId] || {};

  const body = `
    <div style="display: flex; align-items: center; gap: var(--space-md); margin-bottom: var(--space-xl);">
      <div style="width: 42px; height: 42px; border-radius: var(--radius-md); background: ${platform.gradient}; display: flex; align-items: center; justify-content: center; font-size: 1.3rem;">${platform.icon}</div>
      <div style="font-weight: 700; font-size: var(--font-lg);">${platform.label} statistikasi</div>
    </div>
    ${platform.metrics.map(metric => `
      <div class="form-group">
        <label class="form-label">${metricLabels[metric]}</label>
        <input type="number" class="form-input social-metric" data-metric="${metric}" value="${data[metric] || 0}" min="0" />
      </div>
    `).join('')}
  `;

  const footer = `
    <button class="btn btn-ghost" id="social-cancel">Bekor qilish</button>
    <button class="btn btn-primary" id="social-save">💾 Saqlash</button>
  `;

  const overlay = showModal({
    title: `${platform.icon} ${platform.label} yangilash`,
    body,
    footer,
    width: 420
  });

  overlay.querySelector('#social-cancel').addEventListener('click', closeModal);

  overlay.querySelector('#social-save').addEventListener('click', () => {
    const stats = Store.get(Store.KEYS.SOCIAL_STATS) || {};
    const updatedData = { updatedAt: new Date().toISOString() };
    
    overlay.querySelectorAll('.social-metric').forEach(input => {
      updatedData[input.dataset.metric] = parseInt(input.value) || 0;
    });

    // Save history entry
    const historyKey = `social_history_${platformId}`;
    const history = Store.getCollection(historyKey);
    history.push({
      id: crypto.randomUUID(),
      ...updatedData,
      date: new Date().toISOString().split('T')[0],
    });
    Store.set(historyKey, history.slice(-30)); // Keep last 30 entries

    stats[platformId] = updatedData;
    Store.set(Store.KEYS.SOCIAL_STATS, stats);

    showToast({ type: 'success', title: `${platform.label} yangilandi!` });
    closeModal();
    renderSocial(document.getElementById('main-content'));
  });
}

async function renderSocialChart() {
  try {
    const { Chart, registerables } = await import('chart.js');
    Chart.register(...registerables);

    const canvas = document.getElementById('social-chart');
    if (!canvas) return;

    // Gather history data
    const datasets = [];
    const allDates = new Set();

    socialPlatforms.forEach(platform => {
      const history = Store.getCollection(`social_history_${platform.id}`);
      history.forEach(h => allDates.add(h.date));
    });

    const sortedDates = [...allDates].sort();
    const labels = sortedDates.length > 0 ? sortedDates : ['Bugun'];

    socialPlatforms.forEach(platform => {
      const history = Store.getCollection(`social_history_${platform.id}`);
      const mainMetric = platform.metrics[0]; // followers/subscribers/connections
      
      const data = labels.map(date => {
        const entry = history.find(h => h.date === date);
        return entry ? entry[mainMetric] || 0 : 0;
      });

      datasets.push({
        label: platform.label,
        data,
        borderColor: platform.color,
        backgroundColor: platform.color + '20',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointRadius: 3,
        pointHoverRadius: 6,
      });
    });

    new Chart(canvas, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#9e9eb8', font: { family: 'Inter' } }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#9e9eb8', font: { family: 'Inter' } }
          },
          y: {
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { color: '#9e9eb8', font: { family: 'Inter' } }
          }
        }
      }
    });
  } catch (err) {
    console.warn('Chart.js yuklanmadi:', err);
  }
}

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(2) + 'K';
  return num.toString();
}

// YouTube ISO 8601 davomiylikni sekundga aylantirish (PT1M30S -> 90)
function parseDuration(duration) {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}
