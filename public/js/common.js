/* Phần dùng chung: ngôn ngữ, gọi API, giao diện (theme), tiện ích */
(function (global) {
  'use strict';

  /* ---------- localStorage an toàn ---------- */
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------- tiện ích văn bản ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // __gạch chân__  **đậm**  xuống dòng
  const fmt = (s) => esc(s).replace(/__(.+?)__/g, '<u class="ul">$1</u>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const plain = (s) => String(s == null ? '' : s).replace(/__(.+?)__/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1');
  const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ');
  const uid = (p) => (p || 'q') + Math.random().toString(36).slice(2, 8);
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Tạo phần tử DOM nhanh
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) el.style.setProperty(sk, v[sk]); else el.style[sk] = v[sk]; } }
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat(Infinity).forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }

  /* ---------- làm sạch HTML ghi chú ---------- */
  const OK_TAGS = new Set('B I U STRONG EM P BR UL OL LI H2 H3 H4 A IMG SPAN DIV TABLE THEAD TBODY TR TD TH IFRAME HR MARK FONT BLOCKQUOTE SMALL SUB SUP FIGURE FIGCAPTION'.split(' '));
  const OK_ATTR = new Set(['style', 'class', 'target', 'rel', 'alt', 'width', 'height', 'allow', 'allowfullscreen', 'frameborder', 'title', 'color', 'colspan', 'rowspan']);
  function sanitize(html) {
    const doc = new DOMParser().parseFromString('<body>' + String(html || ''), 'text/html');
    (function walk(n) {
      Array.from(n.children).forEach((c) => {
        if (!OK_TAGS.has(c.tagName)) { c.remove(); return; }
        Array.from(c.attributes).forEach((a) => {
          const nm = a.name.toLowerCase(), v = a.value.trim();
          if (nm === 'href' || nm === 'src') { if (!/^(https?:|\/|data:image\/|mailto:)/i.test(v)) c.removeAttribute(a.name); }
          else if (!OK_ATTR.has(nm)) c.removeAttribute(a.name);
        });
        if (c.tagName === 'IFRAME') {
          const s = c.getAttribute('src') || '';
          if (!/^https:\/\/(drive|docs)\.google\.com\//.test(s) && !/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//.test(s)) { c.remove(); return; }
        }
        if (c.tagName === 'A') { c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener noreferrer'); }
        if (c.hasAttribute('style')) c.setAttribute('style', c.getAttribute('style').replace(/url\([^)]*\)|expression\([^)]*\)|position\s*:[^;]*/gi, ''));
        walk(c);
      });
    })(doc.body);
    return doc.body.innerHTML;
  }
  // Link Google Drive -> iframe xem trước (cần chia sẻ "Bất kỳ ai có đường liên kết")
  function driveEmbedUrl(url) {
    let m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(url) || /drive\.google\.com\/open\?id=([\w-]+)/.exec(url);
    if (m) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
    m = /docs\.google\.com\/(document|presentation|spreadsheets|forms)\/d\/([\w-]+)/.exec(url);
    if (m) return 'https://docs.google.com/' + m[1] + '/d/' + m[2] + '/' + (m[1] === 'presentation' ? 'embed' : 'preview');
    m = /drive\.google\.com\/drive\/folders\/([\w-]+)/.exec(url);
    if (m) return 'https://drive.google.com/embeddedfolderview?id=' + m[1] + '#list';
    return null;
  }

  /* ---------- Song ngữ ---------- */
  const D = {
    home: ['Trang chủ', 'Home'], chooseLevel: ['Chọn lớp / trình độ của em', 'Pick your level'],
    noAsg: ['Chưa có bài tập nào ở mục này.', 'No assignments here yet.'], nQ: ['câu', 'questions'],
    back: ['Quay lại', 'Back'], notes: ['Ghi chú trước khi làm bài', 'Notes before you start'],
    yourName: ['Tên của em', 'Your name'], yourClass: ['Lớp (không bắt buộc)', 'Class (optional)'],
    needName: ['Em hãy nhập tên nhé!', 'Please enter your name!'], start: ['Bắt đầu làm bài', 'Start'],
    submit: ['Nộp bài', 'Submit'], confirmSubmit: ['Em còn {n} câu chưa làm. Vẫn nộp bài?', 'You have {n} unanswered. Submit anyway?'],
    answered: ['Đã làm', 'Answered'], hl: ['Tô sáng', 'Highlight'], ul: ['Gạch chân', 'Underline'], er: ['Xóa nét', 'Erase'], off: ['Tắt', 'Off'],
    hlHint: ['Chọn công cụ rồi bôi đen chữ để tô / gạch chân', 'Pick a tool, then select text to mark it'],
    check: ['Kiểm tra', 'Check'], correct: ['Chính xác!', 'Correct!'], wrong: ['Chưa đúng', 'Not quite'], none: ['Chưa trả lời', 'No answer'],
    yourAns: ['Em trả lời', 'Your answer'], rightAns: ['Đáp án đúng', 'Correct answer'], explain: ['Giải thích', 'Explanation'],
    score: ['Điểm', 'Score'], correctN: ['Đúng', 'Correct'], wrongN: ['Sai', 'Wrong'],
    m90: ['Xuất sắc! 🏆', 'Outstanding! 🏆'], m70: ['Giỏi lắm! 🎉', 'Great job! 🎉'], m50: ['Khá tốt, cố thêm chút nữa! 💪', 'Good, keep going! 💪'], m0: ['Đừng nản, mình sửa lỗi sai nhé! 🌱', "Don't give up – let's fix the mistakes! 🌱"],
    showAll: ['Xem tất cả', 'Show all'], showWrong: ['Chỉ câu sai', 'Wrong only'],
    redo: ['Làm lại câu sai', 'Redo mistakes'], retry: ['Làm lại cả bài', 'Try everything again'], roundN: ['Lượt sửa lỗi', 'Redo round'],
    allFixed: ['Tuyệt vời, em đã sửa hết lỗi! 🎉', 'Amazing, you fixed every mistake! 🎉'],
    sending: ['Đang gửi kết quả…', 'Sending result…'], sent: ['Đã gửi kết quả cho giáo viên ✓', 'Result sent to your teacher ✓'],
    sendFail: ['Chưa gửi được kết quả.', 'Could not send the result.'], resend: ['Gửi lại', 'Resend'],
    previewMode: ['Chế độ xem thử – không gửi kết quả', 'Preview – result is not sent'],
    loading: ['Đang tải…', 'Loading…'], error: ['Có lỗi xảy ra', 'Something went wrong'], notFound: ['Không tìm thấy bài tập', 'Assignment not found'],
    bank: ['Từ gợi ý', 'Word bank'], cue: ['Từ gợi ý', 'Cue word'], orderHint: ['Chạm vào từ theo thứ tự để xếp câu', 'Tap the words in order to build the sentence'],
    reset: ['Xếp lại', 'Reset'], pick: ['— chọn —', '— choose —'], listen: ['Nghe', 'Listen'],
    type_mcq: ['Trắc nghiệm', 'Multiple choice'], type_match: ['Nối nghĩa', 'Matching'], type_pron: ['Phát âm', 'Pronunciation'],
    type_fill: ['Điền từ', 'Fill in'], type_cloze: ['Đục lỗ', 'Cloze'], type_reading: ['Đọc hiểu', 'Reading'],
    type_order: ['Sắp xếp câu', 'Sentence order'], type_rewrite: ['Viết lại câu', 'Rewrite'], type_compose: ['Viết câu từ từ gợi ý', 'Build a sentence'], type_errid: ['Tìm lỗi sai (A–D)', 'Find the mistake'], type_fixword: ['Sửa từ sai', 'Correct the word'], type_passfix: ['Sửa lỗi trong đoạn văn', 'Correct the passage'],
    fixPh: ['sửa lại / OK', 'fix / OK'], fixNoErr: ['Không có lỗi (OK)', 'No error (OK)'],
    fixHint: ['Mỗi phần gạch chân có thể có lỗi: gõ lại cho đúng. Nếu không có lỗi, gõ OK.', 'Each underlined part may contain a mistake: type the correction. If it is already correct, type OK.'],
    composeHint: ['Dùng các từ/cụm dưới đây để viết thành câu hoàn chỉnh (được thêm từ, chia động từ, đổi dạng từ).', 'Use the words below to write a complete sentence (add words, change verb forms as needed).'],
    type_speak: ['Đọc & chấm phát âm', 'Speaking check'], type_stress: ['Trọng âm', 'Word stress'], type_listening: ['Bài nghe', 'Listening'],
    tapSyllable: ['Chạm vào âm tiết được nhấn trọng âm', 'Tap the stressed syllable'], syllableNo: ['âm tiết thứ', 'syllable'],
    listenPlay: ['Nghe', 'Play'], listenStop: ['Dừng', 'Stop'], playsLeft: ['Còn {n} lượt nghe', '{n} plays left'], noPlays: ['Hết lượt nghe', 'No plays left'],
    audioFail: ['Không phát được âm thanh. Em kiểm tra loa hoặc thử lại nhé.', 'Cannot play the audio. Check your sound and try again.'], transcript: ['Lời bài nghe (transcript)', 'Transcript'],
    listenTip: ['Bấm nút để nghe, sau đó trả lời các câu hỏi.', 'Press play, then answer the questions.'],
    speakTap: ['Bấm micro rồi đọc to', 'Tap the mic and read aloud'], speakListening: ['Đang nghe… hãy đọc to', 'Listening… read aloud'],
    speakAgain: ['Đọc lại', 'Try again'], heardLabel: ['Máy nghe được', 'I heard'], speakMatch: ['Khớp', 'Match'],
    speakUnsupported: ['Trình duyệt này chưa hỗ trợ nhận dạng giọng nói (hãy dùng Chrome hoặc Edge). Em tự đọc to rồi bấm nút bên dưới.', 'This browser cannot recognise speech (use Chrome or Edge). Read aloud, then tap the button below.'],
    speakSelf: ['Em đã đọc to xong', 'I have read it aloud'], speakDenied: ['Chưa được cấp quyền micro. Hãy cho phép micro trong trình duyệt.', 'Microphone permission was denied. Please allow it in your browser.'],
    speakError: ['Không nghe rõ, em thử lại nhé.', "I couldn't hear that, please try again."], speakNeed: ['Cần đạt', 'Needed'],
    speakNoSpeech: ['Chưa nghe thấy giọng em. Kiểm tra micro, đọc to và gần micro hơn rồi thử lại.', "I didn't hear any speech. Check your mic, speak louder and closer, then try again."],
    speakNoMic: ['Không tìm thấy micro. Hãy cắm/bật micro rồi thử lại.', 'No microphone found. Plug in or enable one and try again.'],
    speakNetwork: ['Nhận dạng giọng nói cần có mạng. Kiểm tra kết nối rồi thử lại.', 'Speech recognition needs an internet connection. Check it and try again.'],
    speakWrong: ['Đọc đúng mà máy vẫn nghe sai?', 'Read it right but the machine still got it wrong?'],
    speakReport: ['Báo cô/thầy kiểm tra', 'Ask the teacher to check'], speakReported: ['Đã ghi nhận, cô/thầy sẽ nghe lại.', 'Noted, your teacher will check.'],
    time: ['Thời gian', 'Time'], timeUp: ['Hết giờ! Bài được nộp tự động.', "Time's up! Submitted automatically."],
    question: ['Câu', 'Q'], tryOther: ['Chọn bài khác', 'Other assignments'], lang: ['Ngôn ngữ', 'Language'],
    hello: ['Xin chào', 'Hello'], mark: ['Đánh dấu', 'Mark'], practiceTag: ['Có đáp án ngay', 'Instant feedback'], examTag: ['Nộp rồi xem đáp án', 'Answers after submit'],
    minutes: ['phút', 'min'], seconds: ['giây', 'sec'],
  };
  let lang = LS.get('lang', 'both'); // 'vi' | 'en' | 'both'
  const listeners = [];
  function t(key, vars) {
    const e = D[key]; if (!e) return key;
    let s = lang === 'vi' ? e[0] : lang === 'en' ? e[1] : (e[0] === e[1] ? e[0] : e[0] + ' · ' + e[1]);
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }
  function tOne(key, which) { const e = D[key]; return e ? e[which === 'en' ? 1 : 0] : key; }
  function applyI18n(root) {
    (root || document).querySelectorAll('[data-i]').forEach((el) => { el.textContent = t(el.getAttribute('data-i')); });
    (root || document).querySelectorAll('[data-i-ph]').forEach((el) => { el.setAttribute('placeholder', t(el.getAttribute('data-i-ph'))); });
    document.querySelectorAll('.langsw button').forEach((b) => b.classList.toggle('on', b.dataset.l === lang));
    document.documentElement.lang = lang === 'en' ? 'en' : 'vi';
  }
  function setLang(l) { lang = l; LS.set('lang', l); applyI18n(document); listeners.forEach((f) => f(l)); }
  const getLang = () => lang;
  const onLang = (f) => listeners.push(f);
  // Chọn text theo ngôn ngữ từ cặp {vi,en}
  function pick(obj, fallback) {
    if (!obj) return fallback || '';
    if (typeof obj === 'string') return obj;
    if (lang === 'en') return obj.en || obj.vi || fallback || '';
    if (lang === 'vi') return obj.vi || obj.en || fallback || '';
    return obj.vi && obj.en && obj.vi !== obj.en ? obj.vi + ' · ' + obj.en : (obj.vi || obj.en || fallback || '');
  }
  const pair = (vi, en) => (vi || en) ? { vi: vi || en, en: en || vi } : null;

  /* ---------- Giao diện (theme) ---------- */
  const PRESETS = {
    candy:  { name: 'Kẹo ngọt 🍬', c1: '#d6336c', c2: '#1098ad', c3: '#fcc419', bg1: '#fff5f9', bg2: '#e7f9ff', mascot: '🦄', decor: '⭐🌈🍭✏️' },
    ocean:  { name: 'Đại dương 🌊', c1: '#1971c2', c2: '#0ca678', c3: '#ffd43b', bg1: '#eaf6ff', bg2: '#e6fff7', mascot: '🐳', decor: '🐚🌊⭐🫧' },
    sunny:  { name: 'Nắng vàng ☀️', c1: '#e8590c', c2: '#7048e8', c3: '#fab005', bg1: '#fff9e6', bg2: '#fff0e6', mascot: '🦁', decor: '☀️🍊🌻✨' },
    forest: { name: 'Rừng xanh 🌳', c1: '#2b8a3e', c2: '#f08c00', c3: '#74c0fc', bg1: '#f0fff0', bg2: '#fffbe6', mascot: '🦉', decor: '🍀🌿🦋📗' },
    galaxy: { name: 'Thiên hà 🚀', c1: '#7048e8', c2: '#e64980', c3: '#ffd43b', bg1: '#f3f0ff', bg2: '#fff0f6', mascot: '🚀', decor: '🌟🪐🌙✨' },
  };
  /* ---- Giọng đọc (TTS): học sinh tự chọn, nếu chưa chọn thì dùng mặc định do giáo viên đặt ---- */
  const VOICE_PRESETS = [
    ['uk-f', 'Anh–Anh · nữ', 'British · female'], ['us-f', 'Anh–Mỹ · nữ', 'American · female'],
    ['uk-m', 'Anh–Anh · nam', 'British · male'], ['us-m', 'Anh–Mỹ · nam', 'American · male'], ['auto', 'Tự động', 'Automatic'],
  ];
  const MALE_RE = /\b(male|daniel|arthur|oliver|ryan|thomas|george|rishi|gordon|ethan|alfie|noah|guy|andrew|brian|christopher|eric|roger|steffan|davis|james|mark|david|alex|fred|aaron|evan)\b/i;
  const isFemaleName = (n) => /female|nữ/i.test(n) || !MALE_RE.test(n);
  const voiceState = { def: 'uk-f', cache: null, cacheKey: '' };
  function englishVoices() { try { return (global.speechSynthesis ? speechSynthesis.getVoices() : []).filter((v) => /^en/i.test(v.lang)); } catch (e) { return []; } }
  const quality = (n) => (/Natural|Neural|Premium|Enhanced|Online/i.test(n) ? 0 : /Google/i.test(n) ? 1 : 2);
  function pickVoice() {
    const vs = englishVoices(); if (!vs.length) return null;
    const chosen = LS.get('voice_name', ''); if (chosen) { const v = vs.find((x) => x.name === chosen); if (v) return v; }
    const pref = String(LS.get('voice_pref', '') || voiceState.def || 'uk-f');
    const key = pref + '|' + vs.length; if (voiceState.cache && voiceState.cacheKey === key) return voiceState.cache;
    const [acc, g] = pref === 'auto' ? ['us', 'f'] : pref.split('-');
    const lang = acc === 'uk' ? /^en[-_]GB/i : /^en[-_]US/i;
    const rank = (arr) => arr.slice().sort((a, b) => quality(a.name) - quality(b.name))[0] || null;
    const sex = (v) => (g === 'm' ? !isFemaleName(v.name) : isFemaleName(v.name));
    const v = rank(vs.filter((x) => lang.test(x.lang) && sex(x))) || rank(vs.filter((x) => lang.test(x.lang))) || rank(vs.filter((x) => /^en[-_](GB|US)/i.test(x.lang) && sex(x))) || vs[0];
    voiceState.cache = v; voiceState.cacheKey = key; return v;
  }
  const voiceRate = () => Number(LS.get('voice_rate', 0.85)) || 0.85;
  function speakSample(text) { try { const u = new SpeechSynthesisUtterance(text || 'Hello! This is how I sound.'); const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB'; u.rate = voiceRate(); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {} }
  function openVoicePicker() {
    if (!global.speechSynthesis) { toast('Trình duyệt này không hỗ trợ đọc thành tiếng', 3000); return; }
    const old = document.getElementById('voiceDlg'); if (old) old.remove();
    const sel = h('select', { class: 'ctl', style: { width: '100%' } });
    const fill = () => {
      sel.innerHTML = ''; const vs = englishVoices(); const cur = pickVoice();
      const groups = [['🇬🇧 Anh–Anh', (v) => /^en[-_]GB/i.test(v.lang)], ['🇺🇸 Anh–Mỹ', (v) => /^en[-_]US/i.test(v.lang)], ['🌏 Giọng khác', (v) => !/^en[-_](GB|US)/i.test(v.lang)]];
      groups.forEach(([label, fn]) => { const list = vs.filter(fn).sort((a, b) => quality(a.name) - quality(b.name) || a.name.localeCompare(b.name)); if (!list.length) return; const og = h('optgroup', { label }); list.forEach((v) => og.append(h('option', { value: v.name, text: v.name.replace(/^(Microsoft|Google)\s+/, '$1 ') + (isFemaleName(v.name) ? ' · nữ' : ' · nam') + ' (' + v.lang + ')' }))); sel.append(og); });
      if (!vs.length) sel.append(h('option', { text: 'Máy này chưa có giọng tiếng Anh' })); else if (cur) sel.value = cur.name;
    };
    fill(); try { speechSynthesis.onvoiceschanged = fill; } catch (e) {}
    const rate = h('select', { class: 'ctl' }, h('option', { value: '0.7', text: '🐢 Chậm' }), h('option', { value: '0.85', text: 'Vừa' }), h('option', { value: '1', text: '🐇 Nhanh' })); rate.value = String(voiceRate());
    sel.addEventListener('change', () => { LS.set('voice_name', sel.value); speakSample(); });
    rate.addEventListener('change', () => { LS.set('voice_rate', Number(rate.value)); speakSample(); });
    const quick = h('div', { class: 'row', style: { flexWrap: 'wrap', gap: '6px', margin: '8px 0' } }, ...VOICE_PRESETS.map(([id, vi]) => h('button', { type: 'button', class: 'btn sm', onclick: () => { LS.set('voice_name', ''); LS.set('voice_pref', id); voiceState.cache = null; fill(); speakSample(); } }, vi)));
    const dlg = h('div', { id: 'voiceDlg', style: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }, onclick: (e) => { if (e.target === dlg) dlg.remove(); } },
      h('div', { class: 'card', style: { maxWidth: '460px', width: '100%' } }, h('h3', { style: { marginTop: 0 }, text: '🔊 Chọn giọng đọc' }),
        h('div', { class: 'hint', text: 'Chọn nhanh:' }), quick, h('div', { class: 'hint', text: 'Hoặc chọn giọng cụ thể (danh sách phụ thuộc thiết bị của bạn):' }), sel,
        h('div', { class: 'row', style: { marginTop: '8px', alignItems: 'center' } }, h('span', { text: 'Tốc độ:' }), rate, h('button', { type: 'button', class: 'btn alt', onclick: () => speakSample() }, '▶ Nghe thử')),
        h('div', { class: 'row', style: { marginTop: '12px', justifyContent: 'flex-end' } }, h('button', { type: 'button', class: 'btn primary', onclick: () => dlg.remove() }, 'Xong'))));
    document.body.append(dlg);
  }
  const DEFAULT_SITE = {
    voiceDefault: 'uk-f',
    siteName: { vi: 'Lớp học vui', en: 'Fun English Class' },
    tagline: { vi: 'Làm bài tập thật vui – tiến bộ mỗi ngày!', en: 'Fun practice – better every day!' },
    announce: { vi: '', en: '' },
    preset: 'candy', ...PRESETS.candy, font: 'Nunito', round: 18, customCss: '', defaultLang: 'both',
    levels: [
      { id: 'a1a2', vi: 'A1–A2 Khởi động', en: 'A1–A2 Starter', emoji: '🌱' },
      { id: 'g5', vi: 'Lớp 5 – Ôn thi CLC', en: 'Grade 5 – CLC prep', emoji: '🎒' },
      { id: 'g6_9', vi: 'Lớp 6–9', en: 'Grades 6–9', emoji: '🚀' },
      { id: 'g10', vi: 'Lớp 10', en: 'Grade 10', emoji: '🌟' },
      { id: 'g11', vi: 'Lớp 11', en: 'Grade 11', emoji: '🔥' },
      { id: 'g12', vi: 'Lớp 12 – THPTQG', en: 'Grade 12 – National exam', emoji: '🏆' },
    ],
  };
  const mergeSite = (s) => Object.assign(JSON.parse(JSON.stringify(DEFAULT_SITE)), s || {});
  function onColor(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#fff';
    const n = parseInt(m[1], 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) > 0.4 ? '#2b2a4c' : '#fff';
  }
  const FONT_STACK = { Nunito: "'Nunito'", 'Baloo 2': "'Baloo 2'", Quicksand: "'Quicksand'", 'Be Vietnam Pro': "'Be Vietnam Pro'" };
  function applyTheme(site) {
    const s = mergeSite(site), r = document.documentElement.style;
    r.setProperty('--c1', s.c1); r.setProperty('--c2', s.c2); r.setProperty('--c3', s.c3);
    r.setProperty('--bg1', s.bg1); r.setProperty('--bg2', s.bg2); r.setProperty('--on1', onColor(s.c1));
    r.setProperty('--r', (s.round == null ? 18 : s.round) + 'px');
    const fam = FONT_STACK[s.font] || FONT_STACK.Nunito;
    r.setProperty('--font', fam + ",system-ui,-apple-system,'Segoe UI',sans-serif");
    if (!document.getElementById('gfont')) { const l = document.createElement('link'); l.id = 'gfont'; l.rel = 'stylesheet'; document.head.appendChild(l); }
    document.getElementById('gfont').href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(s.font || 'Nunito').replace(/%20/g, '+') + ':wght@400;600;700;800&display=swap&subset=vietnamese';
    const em = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s.decor || '')).map((x) => x.segment)
      : Array.from(s.decor || '')).filter((x) => x.trim());
    if (em.length) {
      const pos = [[30, 50], [120, 40], [190, 110], [60, 130], [140, 190], [20, 215], [210, 220], [90, 90]];
      const txt = em.slice(0, 8).map((e, i) => `<text x='${pos[i][0]}' y='${pos[i][1]}' font-size='${22 + (i % 3) * 6}' opacity='.55'>${e}</text>`).join('');
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'>${txt}</svg>`;
      r.setProperty('--deco', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    } else r.setProperty('--deco', 'none');
    let st = document.getElementById('customcss');
    if (!st) { st = document.createElement('style'); st.id = 'customcss'; document.head.appendChild(st); }
    st.textContent = s.customCss || '';
    return s;
  }

  /* ---------- API ---------- */
  async function api(path, o) {
    o = o || {};
    const headers = Object.assign({}, o.headers || {});
    if (o.admin) { const tk = LS.get('adm_token', ''); if (tk) headers.authorization = 'Bearer ' + tk; }
    const init = { method: o.method || 'GET', headers };
    if (o.body !== undefined) {
      if (o.raw) init.body = o.body; else { init.body = JSON.stringify(o.body); headers['content-type'] = 'application/json'; }
    }
    const r = await fetch('/api' + path, init);
    let data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok) { const err = new Error((data && (data.message || data.error)) || ('HTTP ' + r.status)); err.status = r.status; err.data = data; throw err; }
    return data;
  }

  function toast(msg, ms) {
    const el = h('div', { class: 'toast', text: msg }); document.body.appendChild(el);
    setTimeout(() => el.remove(), ms || 2400);
  }

  global.Common = { pickVoice, voiceRate, speakSample, openVoicePicker, VOICE_PRESETS, voiceState, LS, esc, fmt, plain, norm, uid, shuffle, h, sanitize, driveEmbedUrl, t, tOne, applyI18n, setLang, getLang, onLang, pick, pair, PRESETS, DEFAULT_SITE, mergeSite, applyTheme, onColor, api, toast, D };
  if (typeof module !== 'undefined') module.exports = global.Common;
})(typeof window !== 'undefined' ? window : globalThis);
