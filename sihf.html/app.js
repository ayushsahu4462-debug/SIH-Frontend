/* app.js
   AI Crop Advisor — Unique interactive frontend logic
   Author: Generated uniquely for your Smart India Hackathon project
   Usage: include <script src="app.js"></script> at end of body in index.html
*/

(() => {
  // === Element refs (match index.html IDs) ===
  const el = id => document.getElementById(id);
  const connBadge = el('conn-status');
  const btnGetReco = el('get-reco');
  const btnClear = el('clear-form');
  const btnViewPlan = el('view-plan');
  const btnSaveReco = el('save-reco');
  const imageInput = el('image-input');
  const imgPreview = el('img-preview');
  const diseaseBlock = el('disease-result');
  const diseaseNameEl = el('disease-name');
  const weatherTxt = el('weather-txt');
  const liveLoader = el('live-loader');
  const recBox = el('recommendation');
  const langEnBtn = el('lang-en');
  const langHiBtn = el('lang-hi');
  const voiceBtn = el('voice-btn');
  const refreshWeatherBtn = el('refresh-weather');

  // Form fields
  const fFarmName = el('farm-name');
  const fArea = el('area');
  const fSoilPh = el('soil-ph');
  const fSoilType = el('soil-type');
  const fHistory = el('history');
  const fNotes = el('notes');

  // Result fields
  const rCrop = el('rec-crop');
  const rYield = el('rec-yield');
  const rProfit = el('rec-profit');
  const rSustainBar = el('sustain-bar');

  // Storage key for saved recommendations
  const STORAGE_KEY = 'ai_cropadvisor_saved_recos_v1';

  // Small utility: sleep
  const sleep = ms => new Promise(res => setTimeout(res, ms));

  // === Connectivity handling ===
  function updateConnectivityStatus() {
    const online = navigator.onLine;
    connBadge.textContent = online ? 'ऑनलाइन' : 'ऑफ़लाइन';
    if (online) {
      connBadge.style.background = 'linear-gradient(90deg,var(--accent),var(--accent-2))';
      connBadge.style.color = '#012018';
    } else {
      connBadge.style.background = '';
      connBadge.style.color = '';
    }
  }
  window.addEventListener('online', updateConnectivityStatus);
  window.addEventListener('offline', updateConnectivityStatus);
  updateConnectivityStatus();

  // === Simple i18n toggle (demo) ===
  function switchToEnglish() {
    // Minimal demo translations: update only a few major labels
    document.documentElement.lang = 'en';
    // You can expand these or integrate a full i18n library later
    rCrop.textContent = rCrop.textContent ? rCrop.textContent + ' (EN)' : 'Recommended crop';
    alert('Switched to English (demo). Full i18n integration recommended for production.');
  }
  function switchToHindi() {
    document.documentElement.lang = 'hi';
    alert('हिन्दी चुना गया (डेमो)।');
  }
  langEnBtn.addEventListener('click', switchToEnglish);
  langHiBtn.addEventListener('click', switchToHindi);

  // === Form validation ===
  function validateInput() {
    const name = fFarmName.value.trim();
    const area = parseFloat(fArea.value);
    if (!name) { alert('कृपया खेत / फार्म का नाम भरें।'); fFarmName.focus(); return false; }
    if (isNaN(area) || area <= 0) { alert('कृपया मान्य क्षेत्र (हेक्टेयर) दर्ज करें।'); fArea.focus(); return false; }
    return true;
  }

  // === Mocked recommendation engine (client-side demo) ===
  // NOTE: In production replace with API call to backend ML microservice.
  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateMockRecommendation(formData) {
    // formData: {name, area, soilPh, soilType, history, notes}
    const possibleCrops = {
      loam: ['मूंगफली', 'गन्ना', 'गेहूँ'],
      clay: ['धान', 'सरसों', 'गाजर'],
      sandy: ['चना', 'राजगिरा', 'बाजरा'],
      silt: ['आलू', 'गेहूँ', 'मक्का']
    };
    const cropList = possibleCrops[formData.soilType] || ['मूंगफली', 'गेहूँ'];
    const crop = cropList[randomInt(0, cropList.length - 1)];

    // Yield estimate logic — random but depends slightly on soilPh & area
    const baseYield = randomInt(400, 1200); // kg/ha baseline
    const phFactor = formData.soilPh ? Math.max(0.8, Math.min(1.2, 1 - Math.abs(formData.soilPh - 6.5) * 0.05)) : 1;
    const finalYield = Math.round(baseYield * phFactor);

    // Profit estimate — simple formula with mock mandi price
    const mandiPrice = randomInt(25, 70); // Rs/kg
    const profit = Math.round(finalYield * mandiPrice * formData.area * 0.6); // 0.6 factor for net

    // Sustainability score (0-100)
    const sustain = Math.min(95, Math.round(50 + randomInt(-10, 30) - (formData.history ? formData.history.split(',').length * 2 : 0)));

    return {
      crop,
      yieldPerHa: `${finalYield} kg/ha`,
      profit: `₹ ${profit.toLocaleString('en-IN')}`,
      sustainPercent: sustain
    };
  }

  // === Save / load recommendation to localStorage ===
  function saveRecommendationItem(item) {
    // item: {timestamp, farmName, area, soilPh, soilType, crop, yieldPerHa, profit, sustain}
    const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    arr.unshift(item); // newest first
    // keep only recent 50
    if (arr.length > 50) arr.length = 50;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
    return arr;
  }

  function getSavedRecommendations() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  }

  // === Download helpers ===
  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function exportSavedToCSV() {
    const items = getSavedRecommendations();
    if (!items.length) { alert('Saved suggestions empty.'); return; }
    const header = ['Timestamp','FarmName','Area(ha)','SoilPH','SoilType','Crop','YieldPerHa','Profit','Sustainability'];
    const rows = items.map(it => [
      it.timestamp, it.farmName, it.area, it.soilPh || '', it.soilType, it.crop, it.yieldPerHa, it.profit, it.sustain + '%'
    ]);
    const csv = [header, ...rows].map(r => r.map(cell => `"${String(cell).replace(/"/g,'""')}"`).join(',')).join('\n');
    downloadTextFile('saved_recommendations.csv', csv);
  }

  // === Image preview & client-side resize ===
  function previewAndResizeImage(file, maxWidth = 1200, maxHeight = 1200) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve(null);
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        // compute new size
        let { width, height } = img;
        let ratio = Math.min(1, maxWidth / width, maxHeight / height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => {
          URL.revokeObjectURL(url);
          resolve({ blob, dataUrl: canvas.toDataURL('image/jpeg', 0.78) });
        }, 'image/jpeg', 0.78);
      };
      img.onerror = (e) => {
        URL.revokeObjectURL(url);
        reject(e);
      };
      img.src = url;
    });
  }

  imageInput.addEventListener('change', async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    // Show immediate preview using object URL while resizing runs
    imgPreview.style.display = 'block';
    imgPreview.src = URL.createObjectURL(file);

    // Resize for upload (mock) and then run fake disease detection
    try {
      const resized = await previewAndResizeImage(file, 900, 900);
      if (resized && resized.dataUrl) {
        imgPreview.src = resized.dataUrl;
      }
      diseaseBlock.style.display = 'none';
      // mock small delay for inference
      await sleep(800);
      diseaseBlock.style.display = 'block';
      // Use a small randomized disease name for uniqueness
      const diseaseSamples = ['Leaf Spot', 'Bacterial Blight', 'Powdery Mildew', 'Rust', 'Healthy'];
      const pick = diseaseSamples[randomInt(0, diseaseSamples.length - 1)];
      diseaseNameEl.textContent = pick === 'Healthy' ? 'स्वस्थ दिखता है' : `${pick} (अनुमान)`;
    } catch (err) {
      console.error('Image processing error', err);
      alert('चित्र प्रोसेस करते समय त्रुटि हुई। कृपया फिर कोशिश करें।');
    }
  });

  // === Recommendation flow ===
  btnGetReco.addEventListener('click', async () => {
    if (!validateInput()) return;

    // show loader
    liveLoader.style.display = 'inline-block';
    weatherTxt.textContent = 'डेटा सूचनाएँ लाया जा रहा है...';
    recBox.style.display = 'none';

    // simulate network & server processing
    await sleep(1000 + randomInt(0, 800));

    // mock calling weather & soil APIs here (in prod you will call real endpoints)
    liveLoader.style.display = 'none';
    weatherTxt.textContent = ['Sunny, 29°C', 'Cloudy, 26°C', 'Light rain, 24°C'][randomInt(0,2)] + ' • स्थानिक स्थितियाँ';

    // build formData
    const formData = {
      name: fFarmName.value.trim(),
      area: Math.max(0.01, parseFloat(fArea.value) || 0.01),
      soilPh: parseFloat(fSoilPh.value) || null,
      soilType: fSoilType.value,
      history: fHistory.value.trim(),
      notes: fNotes.value.trim()
    };

    // get mock prediction
    const rec = generateMockRecommendation(formData);

    // Update UI
    rCrop.textContent = `${rec.crop}`;
    rYield.textContent = rec.yieldPerHa;
    rProfit.textContent = `लाभ संभावना: ${rec.profit}`;
    rSustainBar.style.width = `${rec.sustainPercent}%`;

    recBox.style.display = 'block';
    recBox.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Save to local storage automatically (brief)
    const savedItem = {
      timestamp: new Date().toLocaleString('en-IN'),
      farmName: formData.name,
      area: formData.area,
      soilPh: formData.soilPh,
      soilType: formData.soilType,
      crop: rec.crop,
      yieldPerHa: rec.yieldPerHa,
      profit: rec.profit,
      sustain: rec.sustainPercent
    };
    saveRecommendationItem(savedItem);
  });

  // === Clear form ===
  btnClear.addEventListener('click', () => {
    [fFarmName, fArea, fSoilPh, fHistory, fNotes].forEach(inp => inp.value = '');
    rCrop.textContent = '—';
    rYield.textContent = '—';
    rProfit.textContent = '—';
    rSustainBar.style.width = '0%';
    recBox.style.display = 'none';
    diseaseBlock.style.display = 'none';
    imgPreview.style.display = 'none';
    imageInput.value = '';
  });

  // === View plan download (text file) ===
  btnViewPlan.addEventListener('click', () => {
    const farm = fFarmName.value || 'Farm';
    const content = [
      `AI Crop Advisor — क्रॉप प्लान`,
      `Farm: ${farm}`,
      `Area (ha): ${fArea.value || '—'}`,
      `Soil pH: ${fSoilPh.value || '—'}`,
      `Soil Type: ${fSoilType.value || '—'}`,
      `Recommended Crop: ${rCrop.textContent || '—'}`,
      `Estimated Yield: ${rYield.textContent || '—'}`,
      `Profit Estimate: ${rProfit.textContent || '—'}`,
      `Sustainability Score: ${rSustainBar.style.width.replace('%','') || '—'}%`,
      `\n(Generated by AI Crop Advisor prototype)`,
    ].join('\n');
    downloadTextFile(`crop_plan_${(farm).replace(/\s+/g,'_')}.txt`, content);
  });

  // === Save recommendation (explicit button) ===
  btnSaveReco.addEventListener('click', () => {
    if (!rCrop.textContent || rCrop.textContent.trim() === '—') {
      alert('पहले सुझाव प्राप्त करें फिर सहेजें।');
      return;
    }
    const saveObj = {
      timestamp: new Date().toLocaleString('en-IN'),
      farmName: fFarmName.value || 'Farm',
      area: parseFloat(fArea.value) || 0,
      soilPh: parseFloat(fSoilPh.value) || null,
      soilType: fSoilType.value || '',
      crop: rCrop.textContent,
      yieldPerHa: rYield.textContent,
      profit: rProfit.textContent,
      sustain: parseInt((rSustainBar.style.width || '0').replace('%','')) || 0
    };
    saveRecommendationItem(saveObj);
    alert('सुझाव सहेज लिया गया। (स्थानीय ब्राउज़र स्टोरेज)');
  });

  // === Quick export of saved data (attach to one of Quick Actions buttons if you want) ===
  // We'll connect to the first "Quick Actions" button (if it exists) for CSV export:
  (function wireQuickActionsCSV() {
    // find a quick action button by text 'Export CSV' if present
    const buttons = Array.from(document.querySelectorAll('.card .btn'));
    const exportBtn = buttons.find(b => /Export CSV/i.test(b.textContent));
    if (exportBtn) {
      exportBtn.addEventListener('click', exportSavedToCSV);
    }
  })();

  // === Weather refresh (mock) ===
  refreshWeatherBtn.addEventListener('click', async () => {
    liveLoader.style.display = 'inline-block';
    weatherTxt.textContent = 'मौसम अपडेट हो रहा है...';
    await sleep(700 + randomInt(0, 600));
    liveLoader.style.display = 'none';
    const samples = ['Clear, 30°C', 'Partly Cloudy, 27°C', 'Light showers, 24°C', 'Humid, 31°C'];
    weatherTxt.textContent = samples[randomInt(0, samples.length - 1)] + ' • अपडेट';
  });

  // === Voice input (Web Speech API) ===
  voiceBtn.addEventListener('click', () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('वॉइस सपोर्ट उपलब्ध नहीं है। (Chrome/Edge मोबाइल पर Web Speech API प्रयोग करें या server-side STT जोड़ें)');
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const sr = new SpeechRec();
    sr.lang = 'hi-IN';
    sr.interimResults = false;
    sr.maxAlternatives = 1;
    sr.onstart = () => voiceBtn.textContent = 'Listening... 🎙️';
    sr.onerror = (e) => { console.error(e); alert('वॉइस इनपुट में त्रुटि: ' + e.error); voiceBtn.textContent = '🎙️ बोलें'; };
    sr.onend = () => { voiceBtn.textContent = '🎙️ बोलें'; };
    sr.onresult = (ev) => {
      const text = ev.results[0][0].transcript;
      // Simple parsing: try to fill farm name or notes
      if (text.length < 30) {
        fFarmName.value = text;
      } else {
        fNotes.value = text;
      }
      alert('आप ने कहा: ' + text);
    };
    sr.start();
  });

  // === Initialize UI with any saved state ===
  function initFromSaved() {
    const saved = getSavedRecommendations();
    if (saved && saved.length) {
      // If there's a saved recommendation, show the most recent quickly (non-intrusive)
      const recent = saved[0];
      rCrop.textContent = recent.crop || '—';
      rYield.textContent = recent.yieldPerHa || '—';
      rProfit.textContent = recent.profit || '—';
      rSustainBar.style.width = (recent.sustain || 0) + '%';
      recBox.style.display = 'none'; // keep hidden until user requests to view explicitly
    }
  }
  initFromSaved();

  // Expose small helpers for console debugging (optional)
  window.AICropAdvisor = {
    getSavedRecommendations,
    exportSavedToCSV,
    clearSaved: () => { localStorage.removeItem(STORAGE_KEY); alert('Saved data cleared'); }
  };

})(); // IIFE end