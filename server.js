import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import querystring from 'querystring';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// --- Instagram RapidAPI (Bulk Scraper - Global Stable) ---
app.get('/api/social/instagram', async (req, res) => {
  const { username } = req.query;
  
  if (!username) {
    return res.status(400).json({ error: 'Username kerak' });
  }

  const rapidApiKey = process.env.RAPIDAPI_KEY;
  if (!rapidApiKey || rapidApiKey === 'your_rapidapi_key_here') {
    return res.status(400).json({ error: 'RapidAPI kaliti sozlanmagan (.env faylini tekshiring)' });
  }

  try {
    const cleanUsername = username.replace('@', '').trim();
    console.log(`Instagram Bulk API fetch for: ${cleanUsername}`);

    // Using 'Instagram Bulk Scraper' - more stable than Looter
    const response = await fetch(`https://instagram-bulk-scraper-latest.p.rapidapi.com/web_profile_info?username=${cleanUsername}`, {
      method: 'GET',
      headers: {
        'x-rapidapi-key': rapidApiKey,
        'x-rapidapi-host': 'instagram-bulk-scraper-latest.p.rapidapi.com'
      }
    });

    const result = await response.json();
    
    // Structure for this API: data.user...
    if (!result.data || !result.data.user) {
      console.error('RapidAPI Response Error:', result);
      return res.status(400).json({ 
        success: false, 
        error: result.message || 'Profil topilmadi (Yangi API-ga Subscribe qilganingizni tekshiring)' 
      });
    }

    const userData = result.data.user;

    res.json({
      success: true,
      stats: {
        followers: userData.edge_followed_by?.count || 0,
        posts: userData.edge_owner_to_timeline_media?.count || 0,
        username: userData.username,
        name: userData.full_name,
        photo: userData.profile_pic_url_hd || userData.profile_pic_url
      }
    });
  } catch (err) {
    console.error('Instagram RapidAPI connection error:', err);
    res.status(500).json({ success: false, error: 'RapidAPI bilan bog\'lanishda xatolik yuz berdi' });
  }
});

// =============================================
// GEMINI AI CONFIGURATION
// =============================================
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

const SYSTEM_PROMPT = `Sen — professional shaxsiy yordamchi va biznes-maslahatchi AI assistantsan. 
Sening noming "Abdusattor AI Yordamchisi". 
Sen foydalanuvchining kundalik ishlarini tahlil qilish, maslahat berish va rejalar tuzishda yordam berasan.
Javoblaringni O'ZBEK tilida ber.
Javoblaring aniq, qisqa va foydali bo'lsin.
Raqamlar va statistikalarni ko'rsatganda jadval formatida ber.
Tavsiyalar berganda raqamlangan ro'yxat ishlatib ber.`;

// =============================================
// API ROUTES
// =============================================

// --- Umumiy chat endpoint ---
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const { message, context } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Xabar matni kerak" });
    }
    
    const fullPrompt = `${SYSTEM_PROMPT}\n\nFoydalanuvchi konteksti:\n${context || 'Kontekst berilmagan'}\n\nFoydalanuvchi savoli: ${message}`;
    
    const result = await model.generateContent(fullPrompt);
    const response = result.response.text();
    
    res.json({ success: true, response });
  } catch (error) {
    console.error('Gemini chat xatosi:', error.message);
    res.status(500).json({ error: 'AI bilan bog\'lanishda xatolik yuz berdi', details: error.message });
  }
});

// --- Vazifalarni tahlil qilish ---
app.post('/api/gemini/analyze-tasks', async (req, res) => {
  try {
    const { tasks } = req.body;
    
    const prompt = `${SYSTEM_PROMPT}\n\nQuyidagi vazifalar ro'yxatini tahlil qil va quyidagilarni ber:
1. Qaysi vazifalar eng muhim va birinchi bajarilishi kerak
2. Qaysi vazifalar bir-biriga bog'liq
3. Vaqtni tejash uchun maslahatlar
4. Umumiy samaradorlik bahosi (10 ballik shkala)

Vazifalar:\n${JSON.stringify(tasks, null, 2)}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    res.json({ success: true, analysis: response });
  } catch (error) {
    console.error('Task analysis xatosi:', error.message);
    res.status(500).json({ error: 'Tahlil qilishda xatolik', details: error.message });
  }
});

// --- Maqsadlar bo'yicha maslahat ---
app.post('/api/gemini/goal-advice', async (req, res) => {
  try {
    const { goals } = req.body;
    
    const prompt = `${SYSTEM_PROMPT}\n\nQuyidagi maqsadlarni tahlil qilib, har biri uchun:
1. Maqsadga yetish uchun konkret qadamlar
2. Hozirgi progress bo'yicha baho
3. Tezlashtirish uchun maslahatlar
4. Xavflar va to'siqlar

Maqsadlar:\n${JSON.stringify(goals, null, 2)}`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    res.json({ success: true, advice: response });
  } catch (error) {
    console.error('Goal advice xatosi:', error.message);
    res.status(500).json({ error: 'Maslahat berishda xatolik', details: error.message });
  }
});

// --- Kontent g'oyalari generatsiya ---
app.post('/api/gemini/content-ideas', async (req, res) => {
  try {
    const { platform, topic, audience } = req.body;
    
    const prompt = `${SYSTEM_PROMPT}\n\nQuyidagi platforma uchun kontent g'oyalari ber:
Platforma: ${platform || 'Instagram'}
Mavzu: ${topic || 'Umumiy'}
Auditoriya: ${audience || "Ko'rsatilmagan"}

Har bir g'oya uchun:
1. Sarlavha
2. Qisqa tavsif
3. Eng yaxshi joylash vaqti
4. Kutilayotgan engagement darajasi
5. Kerakli materiallar (rasm, video, matn)

5 ta g'oya ber.`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    res.json({ success: true, ideas: response });
  } catch (error) {
    console.error('Content ideas xatosi:', error.message);
    res.status(500).json({ error: "G'oyalar generatsiyasida xatolik", details: error.message });
  }
});

// --- Haftalik/oylik hisobot ---
app.post('/api/gemini/report', async (req, res) => {
  try {
    const { data, period } = req.body;
    
    const prompt = `${SYSTEM_PROMPT}\n\nQuyidagi ma'lumotlar asosida ${period || 'haftalik'} hisobot tayyorla:

Ma'lumotlar:\n${JSON.stringify(data, null, 2)}

Hisobotda quyidagilar bo'lsin:
1. Umumiy natijalar xulosasi
2. Eng yaxshi va eng yomon ko'rsatkichlar
3. O'sish/pasayish tendensiyalari
4. Keyingi hafta/oy uchun tavsiyalar
5. Umumiy baho (10 ballik shkala)`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    res.json({ success: true, report: response });
  } catch (error) {
    console.error('Report xatosi:', error.message);
    res.status(500).json({ error: 'Hisobot tayyorlashda xatolik', details: error.message });
  }
});

// --- Loyiha tahlili ---
app.post('/api/gemini/project-analysis', async (req, res) => {
  try {
    const { project } = req.body;
    
    const prompt = `${SYSTEM_PROMPT}\n\nQuyidagi loyihani tahlil qil:

Loyiha ma'lumotlari:\n${JSON.stringify(project, null, 2)}

Tahlilda quyidagilar bo'lsin:
1. Loyiha holati bahosi
2. Xavflar va muammolar
3. Keyingi qadamlar uchun aniq tavsiyalar
4. Muddat bo'yicha prognoz
5. Resurslarni optimallashtirish maslahatlari`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    res.json({ success: true, analysis: response });
  } catch (error) {
    console.error('Project analysis xatosi:', error.message);
    res.status(500).json({ error: 'Loyiha tahlilida xatolik', details: error.message });
  }
});

// =============================================
// SOCIAL MEDIA SYNC ROUTES (REAL-TIME API)
// =============================================

// --- YouTube Stats ---
app.get('/api/social/youtube', async (req, res) => {
  try {
    const { apiKey, channelId } = req.query;
    if (!apiKey || !channelId) return res.status(400).json({ error: "API Key va Channel ID kerak" });

    const url = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelId}&key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.items && data.items.length > 0) {
      const stats = data.items[0].statistics;
      res.json({
        success: true,
        stats: {
          subscribers: parseInt(stats.subscriberCount),
          views: parseInt(stats.viewCount),
          videos: parseInt(stats.videoCount)
        }
      });
    } else {
      res.status(404).json({ error: "Kanal topilmadi" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// --- LinkedIn Auth ---
app.get('/api/auth/linkedin', (req, res) => {
  // Yangi LinkedIn App'lar uchun OIDC scope'lari: openid, profile, email
  const scope = 'openid profile email w_member_social'; 
  const redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3001/api/auth/linkedin/callback';
  
  const authUrl = `https://www.linkedin.com/oauth/v2/authorization?${querystring.stringify({
    response_type: 'code',
    client_id: process.env.LINKEDIN_CLIENT_ID,
    redirect_uri: redirectUri,
    state: 'random_state_string',
    scope: scope
  })}`;
  
  console.log('LinkedIn Auth Redirecting to:', authUrl);
  res.redirect(authUrl);
});

app.get('/api/auth/linkedin/callback', async (req, res) => {
  const { code, state, error } = req.query;
  
  if (error) {
    return res.send(`<html><body><script>window.opener.postMessage({ type: 'linkedin_error', error: '${error}' }, '*'); window.close();</script></body></html>`);
  }

  try {
    const redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3001/api/auth/linkedin/callback';
    
    console.log('LinkedIn Token Exchange: Attempting with body parameters...');

    const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: querystring.stringify({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: redirectUri,
        client_id: process.env.LINKEDIN_CLIENT_ID,
        client_secret: process.env.LINKEDIN_CLIENT_SECRET
      })
    });

    const data = await response.json();

    if (data.access_token) {
      console.log('LinkedIn Token Exchange: SUCCESS!');
      // ... same response logic ...
      // Send the token back to the frontend via postMessage and close the popup
      res.send(`
        <html>
          <body>
            <script>
              window.opener.postMessage({ 
                type: 'linkedin_auth_success', 
                accessToken: '${data.access_token}' 
              }, '*');
              window.close();
            </script>
            <p>Muvaffaqiyatli! Oyna yopilmoqda...</p>
          </body>
        </html>
      `);
    } else {
      console.error('LinkedIn Token Error details:', data);
      res.status(400).json({ 
        error: 'Token olishda xatolik', 
        details: data,
        message: 'LinkedIn Client Authentication failed. Please check Client ID/Secret.'
      });
    }
  } catch (err) {
    console.error('LinkedIn callback error:', err);
    res.status(500).json({ error: err.message });
  }
});

// --- LinkedIn Stats ---
app.get('/api/social/linkedin', async (req, res) => {
  try {
    const { accessToken, orgId } = req.query;
    if (!accessToken || !orgId) return res.status(400).json({ error: "Access Token va Org ID kerak" });

    // 1. Get User Profile Info (Name and Photo) from OIDC endpoint
    const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });
    const profileData = await profileRes.json();
    
    console.log('LinkedIn Profile Data:', JSON.stringify(profileData));

    // 2. Try to get network sizes
    const urn = orgId === 'me' ? 'urn:li:person:me' : `urn:li:organization:${orgId}`;
    const type = orgId === 'me' ? 'MEMBER_FOLLOWED_BY_MEMBER' : 'COMPANY_FOLLOWED_BY_MEMBER';

    const url = `https://api.linkedin.com/v2/networkSizes/${urn}?edgeType=${type}`;

    const response = await fetch(url, {
      headers: { 'Authorization': `Bearer ${accessToken}` }
    });
    const data = await response.json();
    
    console.log('LinkedIn Stats Response:', JSON.stringify(data));

    if (data.firstDegreeSize !== undefined) {
      res.json({
        success: true,
        stats: { 
          followers: data.firstDegreeSize,
          type: orgId === 'me' ? 'Person' : 'Org',
          user: {
            name: profileData.name || profileData.given_name,
            photo: profileData.picture
          }
        }
      });
    } else {
      // Fallback: return profile info even if stats are restricted
      res.json({
        success: true,
        stats: { 
          followers: 'Ulangan', 
          message: 'Personal API cheklangan',
          user: {
            name: profileData.name || profileData.given_name,
            photo: profileData.picture
          }
        }
      });
    }
  } catch (error) {
    console.error('LinkedIn Stats Error:', error);
    res.status(500).json({ error: error.message });
  }
});

// --- Social Config Persistence ---
const CONFIG_FILE = path.join(__dirname, 'social_config.json');

// Get global social config
app.get('/api/config/social', (req, res) => {
  if (!fs.existsSync(CONFIG_FILE)) {
    return res.json({});
  }
  try {
    const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    res.json(config);
  } catch (err) {
    res.status(500).json({ error: 'Config o\'qishda xatolik' });
  }
});

// Update global social config
app.post('/api/config/social', (req, res) => {
  try {
    const currentConfig = fs.existsSync(CONFIG_FILE) ? JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) : {};
    const newConfig = { ...currentConfig, ...req.body };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(newConfig, null, 2));
    res.json({ success: true, config: newConfig });
  } catch (err) {
    res.status(500).json({ error: 'Config saqlashda xatolik' });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('Something broke!');
});

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'Abdusattor Working Calendar API',
    geminiConfigured: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here',
    timestamp: new Date().toISOString()
  });
});

// =============================================
// START SERVER (Condition for Vercel/Local)
// =============================================
const isVercel = process.env.VERCEL || process.env.NODE_ENV === 'production';

if (!isVercel) {
  app.listen(PORT, () => {
    console.log(`\n🚀 Abdusattor Working Calendar API`);
    console.log(`📡 Server: http://localhost:${PORT}`);
    console.log(`🤖 Gemini AI: ${process.env.GEMINI_API_KEY ? '✅ Ulangan' : '❌ API kalit yo\'q'}`);
    console.log(`\nAPI endpoints:`);
    console.log(`  POST /api/gemini/chat            — Umumiy suhbat`);
    console.log(`  POST /api/gemini/analyze-tasks    — Vazifalar tahlili`);
    console.log(`  POST /api/gemini/goal-advice      — Maqsadlar bo'yicha maslahat`);
    console.log(`  POST /api/gemini/content-ideas    — Kontent g'oyalari`);
    console.log(`  POST /api/gemini/report           — Hisobot generatsiya`);
    console.log(`  POST /api/gemini/project-analysis — Loyiha tahlili`);
    console.log(`  GET  /api/health                  — Server holati\n`);
  });
}

export default app;
