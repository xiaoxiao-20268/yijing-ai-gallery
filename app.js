/* ============================================================
   艺境 — GitHub Pages 静态版
   数据保存在浏览器 localStorage，功能与云端版一致
   ============================================================ */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var KEY = { works: 'yijing_works_v1', profile: 'yijing_profile_v1', session: 'yijing_session_v1' };
  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var SEED = [
    { id: 1, title: '清醒绽放', owner_name: '艺境策展', description: '一场关于指数生长与柔光的实验。生成形态如光合记忆般层层展开。', category: 'image', tags: '生成艺术,花卉,扩散', cover_data: 'theme:nebula', likes: 128, created_at: '2026-11-20T10:00:00Z' },
    { id: 2, title: '静谧之间', owner_name: '艺境策展', description: '以晨雾的色调绘就极简地平线。一场关于克制的练习。', category: 'image', tags: '风景,极简,超现实', cover_data: 'theme:dune', likes: 96, created_at: '2026-11-18T10:00:00Z' },
    { id: 3, title: '柔软机械', owner_name: '艺境策展', description: '铬金属如织物般流动。一场关于有机与制造之间边界消弭的沉思。', category: 'image', tags: '铬金属,抽象,形态', cover_data: 'theme:orbit', likes: 211, created_at: '2026-11-15T10:00:00Z' },
    { id: 4, title: '信号花园', owner_name: '艺境策展', description: '递归的图案组织成一座鲜活的网格，每个单元都与邻居彼此呼应。', category: 'image', tags: '图案,生成艺术,故障美学', cover_data: 'theme:grid', likes: 74, created_at: '2026-11-12T10:00:00Z' },
    { id: 5, title: '余像 第七号', owner_name: '艺境策展', description: '光记得运动的形状。长曝光被译成纯粹的渐变。', category: 'image', tags: '光,运动,抽象', cover_data: 'theme:wave', likes: 163, created_at: '2026-11-10T10:00:00Z' },
    { id: 6, title: '关于合成梦境的札记', owner_name: '艺境策展', description: '机器并不想象。它只是重组我们已做过的梦，再以比记忆更陌生的模样交还。一篇关于生成时代作者身份的简短宣言。', category: 'text', tags: '随笔,宣言,文字', cover_data: 'theme:ink', likes: 88, created_at: '2026-11-08T10:00:00Z' },
    { id: 7, title: '提示词即媒介', owner_name: '艺境策展', description: '提示词不是指令，而是一份乐谱。模型是乐队，图像则是永不重复的演出。', category: 'text', tags: '随笔,理论,文字', cover_data: 'theme:ink2', likes: 132, created_at: '2026-11-05T10:00:00Z' },
    { id: 8, title: '色彩研究', owner_name: '艺境策展', description: '一场没有主体的色彩探究。六种色相在同一表面上彼此协商。', category: 'image', tags: '色彩,渐变,研究', cover_data: 'theme:aurora', likes: 105, created_at: '2026-11-01T10:00:00Z' }
  ];

  var toastTimer;
  function toast(msg, isErr) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 3600);
  }
  function uid() { return Date.now() + '-' + Math.random().toString(36).slice(2, 8); }
  function fmtDate(s) {
    try { var d = new Date(s); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); }
    catch (e) { return ''; }
  }

  var state = {
    session: lsGet(KEY.session, null),
    profile: lsGet(KEY.profile, null),
    works: lsGet(KEY.works, null) || SEED.slice(),
    filter: 'all', sort: 'new', currentWork: null, publishCat: 'image', publishFile: null, publishCover: null
  };
  if (!lsGet(KEY.works, null)) lsSet(KEY.works, state.works);

  function saveWorks() { lsSet(KEY.works, state.works); }
  function saveProfile() { lsSet(KEY.profile, state.profile); }
  function saveSession() { lsSet(KEY.session, state.session); }

  /* ---------- 用户 ---------- */
  function renderUser() {
    var s = state.session;
    var chip = $('#userChip'), signBtn = $('#signInBtn');
    if (s && s.name) {
      chip.hidden = false; if (signBtn) signBtn.style.display = 'none';
      $('#navName').textContent = s.name;
      $('#editProfileBtn').textContent = '编辑资料';
    } else {
      chip.hidden = true; if (signBtn) signBtn.style.display = '';
    }
  }

  /* ---------- 作品 ---------- */
  function renderStats() {
    var w = state.works;
    $('#statWorks').textContent = String(w.length).padStart(2, '0');
    $('#cntAll').textContent = w.length;
    $('#cntImage').textContent = w.filter(function (x) { return x.category === 'image'; }).length;
    $('#cntText').textContent = w.filter(function (x) { return x.category === 'text'; }).length;
    $('#cntVideo').textContent = w.filter(function (x) { return x.category === 'video'; }).length;
  }

  var GC_THEMES = ['nebula', 'dune', 'orbit', 'grid', 'wave', 'aurora'];
  function coverMarkup(w, detailMode) {
    if (w.cover_data && /^data:image/.test(w.cover_data)) {
      return '<img src="' + esc(w.cover_data) + '" alt="' + esc(w.title) + '" loading="lazy" />';
    }
    var theme = (w.cover_data || 'theme:nebula').replace('theme:', '');
    var safe = GC_THEMES.indexOf(theme) >= 0 ? theme : 'nebula';
    var label = String(w.tags || '生成艺术').split(',')[0].trim().toUpperCase().slice(0, 22);
    return '<div class="gen-cover gc-' + safe + (detailMode ? ' detail-cover' : '') + '"><span>' + esc(label) + '</span></div>';
  }

  function filteredWorks() {
    var arr = state.works.filter(function (w) { return state.filter === 'all' ? true : w.category === state.filter; });
    if (state.sort === 'likes') arr.sort(function (a, b) { return (b.likes || 0) - (a.likes || 0); });
    else if (state.sort === 'title') arr.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    else arr.sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
    return arr;
  }

  function renderWorks() {
    var grid = $('#worksGrid');
    var arr = filteredWorks();
    $('#emptyState').hidden = arr.length > 0;
    grid.innerHTML = arr.map(function (w, i) {
      var num = String(i + 1).padStart(2, '0');
      var author = (w.owner_name || '艺境策展').toUpperCase();
      var tags = String(w.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 3);
      var desc = (w.description || '').slice(0, 90);

      if (w.category === 'text') {
        var q = (w.description || w.title).slice(0, 120);
        return '<article class="work" data-id="' + w.id + '">' +
          '<div class="work-textcard"><span class="work-num">' + num + '</span>' +
          '<p class="q">' + esc(q) + (q.length >= 120 ? '…' : '') + '</p>' +
          '<div class="work-meta mono">' + esc(author) + ' — 文字作品</div></div>' +
          '<div class="work-info"><h3>' + esc(w.title) + '</h3>' +
          '<div class="work-meta mono">' + esc(author) + ' · ♥ ' + (w.likes || 0) + '</div>' +
          (tags.length ? '<div class="work-tags mono">' + tags.map(function (t) { return '#' + esc(t); }).join('  ') + '</div>' : '') +
          '</div></article>';
      }

      var media = '<div class="work-media"><span class="work-num">' + num +
        (w.category === 'video' ? ' / ▶' : '') + '</span>' +
        coverMarkup(w) +
        (w.category === 'video' && w.cover_data && /^data:image/.test(w.cover_data) ? '<span class="play-mark">▶</span>' : '') +
        '</div>';
      return '<article class="work' + (w.category === 'video' ? ' play' : '') + '" data-id="' + w.id + '">' + media +
        '<div class="work-info"><h3>' + esc(w.title) + '</h3>' +
        '<div class="work-meta mono">' + esc(author) + ' · ' +
        (w.category === 'video' ? '影像' : '图像') + ' · ♥ ' + (w.likes || 0) + '</div>' +
        (desc ? '<p class="work-desc">' + esc(desc) + (desc.length >= 90 ? '…' : '') + '</p>' : '') +
        (tags.length ? '<div class="work-tags mono">' + tags.map(function (t) { return '#' + esc(t); }).join('  ') + '</div>' : '') +
        '</div></article>';
    }).join('');
    $$('.work', grid).forEach(function (card) {
      card.addEventListener('click', function () {
        var w = state.works.filter(function (x) { return x.id === Number(card.dataset.id); })[0];
        if (w) openDetail(w);
      });
    });
    renderArchive();
  }

  /* ---------- 档案 ---------- */
  function renderArchive() {
    var list = $('#archiveList');
    if (!list) return;
    var texts = state.works.filter(function (w) { return w.category === 'text'; });
    if (!texts.length) {
      list.innerHTML = '<p class="mono" style="padding:18px 0;opacity:.6">// 暂无文字档案 — 发布文字作品后会出现在这里</p>';
      return;
    }
    list.innerHTML = texts.map(function (w, i) {
      return '<div class="arch-item" data-id="' + w.id + '">' +
        '<button class="arch-head" type="button">' +
        '<span class="arch-num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="arch-title">' + esc(w.title) + '</span>' +
        '<span class="arch-year">' + (fmtDate(w.created_at) || '—') + '</span>' +
        '<span class="arch-toggle">+</span></button>' +
        '<div class="arch-body"><div class="arch-body-inner">' + esc(w.description || '') + '</div></div></div>';
    }).join('');
    $$('.arch-item', list).forEach(function (item) {
      var head = $('.arch-head', item);
      var body = $('.arch-body', item);
      var tg = $('.arch-toggle', item);
      head.addEventListener('click', function () {
        var open = item.classList.toggle('open');
        tg.textContent = open ? '−' : '+';
        body.style.maxHeight = open ? (body.scrollHeight + 'px') : '0';
        var w = state.works.filter(function (x) { return x.id === Number(item.dataset.id); })[0];
        if (w) state.currentWork = w;
      });
    });
  }

  /* ---------- 详情 ---------- */
  function openDetail(w) {
    state.currentWork = w;
    var media = $('#detailMedia');
    if (w.category === 'text') {
      media.innerHTML = '<div style="align-self:stretch;display:flex;flex-direction:column;justify-content:center;padding:clamp(30px,4.5vw,64px);color:var(--bg)">' +
        '<div style="font-family:var(--display);font-size:58px;line-height:.5;color:var(--accent);margin-bottom:22px">“</div>' +
        '<div style="font-size:clamp(17px,2vw,26px);line-height:1.75;white-space:pre-wrap">' + esc(w.description || '') + '</div></div>';
    } else if (w.cover_data && /^data:image/.test(w.cover_data)) {
      media.innerHTML = '<img src="' + esc(w.cover_data) + '" alt="' + esc(w.title) + '" />';
      if (w.category === 'video' && w.videoData) {
        var vb = document.createElement('button');
        vb.className = 'btn btn-solid'; vb.textContent = '▶ 播放视频'; vb.style.margin = '16px';
        vb.style.fontWeight = '700'; vb.style.border = 'var(--line)'; vb.style.padding = '10px 18px';
        vb.style.color = 'var(--ink)'; vb.style.background = 'var(--accent)'; vb.style.cursor = 'pointer';
        vb.addEventListener('click', function () {
          $('#detailMedia').innerHTML = '<video src="' + esc(w.videoData) + '" controls autoplay playsinline></video>';
        });
        media.appendChild(vb);
      }
    } else {
      media.innerHTML = coverMarkup(w, true).replace('class="gen-cover ', 'class="detail-cover gen-cover ');
    }
    var catLabel = w.category === 'image' ? '图像' : w.category === 'video' ? '影像' : '文字';
    $('#detailCat').textContent = (catLabel || '图像').toUpperCase();
    $('#detailTitle').textContent = w.title;
    $('#detailMeta').textContent = '作者 ' + (w.owner_name || '艺境策展') + ' · ' + (catLabel || '图像') + ' · ' + (w.likes || 0) + ' 次赞赏';
    $('#detailDesc').textContent = w.description || '暂无描述。';
    var tags = String(w.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    $('#detailTags').innerHTML = tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
    $('#detailDate').textContent = fmtDate(w.created_at);
    $('#likeCount').textContent = w.likes || 0;
    var liked = localStorage.getItem('yijing_liked_' + w.id);
    $('#likeBtn').classList.toggle('liked', !!liked);
    var isMine = state.session && w.owner_name === state.session.name;
    $('#deleteBtn').hidden = !isMine;
    openModal('#detailModal');
  }

  $('#likeBtn').addEventListener('click', function () {
    var w = state.currentWork; if (!w) return;
    var key = 'yijing_liked_' + w.id;
    if (localStorage.getItem(key)) { toast('你已经赞赏过这件作品了。'); return; }
    if (!state.session) { toast('请先设置创作者名字。', true); openModal('#authModal'); return; }
    w.likes = (Number(w.likes) || 0) + 1;
    saveWorks();
    localStorage.setItem(key, '1');
    $('#likeCount').textContent = w.likes;
    this.classList.add('liked');
    renderStats(); renderWorks();
    toast('感谢你的赞赏。');
  });

  $('#deleteBtn').addEventListener('click', function () {
    var w = state.currentWork; if (!w) return;
    if (!confirm('确定删除《' + w.title + '》吗？此操作不可撤销。')) return;
    state.works = state.works.filter(function (x) { return x.id !== w.id; });
    saveWorks(); closeModal('#detailModal'); renderWorks(); renderStats();
    toast('作品已删除。');
  });

  /* ---------- 发布 ---------- */
  function openPublish() {
    if (!state.session) { toast('请先设置创作者名字。', true); openModal('#authModal'); return; }
    resetPublishForm(); openModal('#publishModal');
  }
  function resetPublishForm() {
    $('#pubTitle').value = ''; $('#pubDesc').value = ''; $('#pubTags').value = '';
    $('#pubFile').value = ''; state.publishFile = null; state.publishCover = null;
    setPublishCat('image');
    $('#dzPreview').hidden = true; $('#dropzoneInner').hidden = false;
    $('#dzSub').textContent = 'JPG、PNG、WEBP、GIF 或 MP4 · 最大 200 MB';
  }
  function setPublishCat(cat) {
    state.publishCat = cat;
    $$('.cat-opt').forEach(function (b) { b.classList.toggle('active', b.dataset.cat === cat); });
    var hint = $('#mediaHint'), sub = $('#dzSub');
    if (cat === 'text') { hint.textContent = '（可选——无需文件）'; sub.textContent = '文字作品会自动排版，文件可选。'; $('#pubFile').accept = 'image/*'; }
    else if (cat === 'video') { hint.textContent = '（视频）'; sub.textContent = '上传 MP4、MOV 或 WEBM · 最大 100 MB'; $('#pubFile').accept = 'video/*'; }
    else { hint.textContent = '（图片）'; sub.textContent = 'JPG、PNG、WEBP 或 GIF · 最大 100 MB'; $('#pubFile').accept = 'image/*'; }
  }
  $$('.cat-opt').forEach(function (b) { b.addEventListener('click', function () { setPublishCat(b.dataset.cat); }); });

  var dz = $('#dropzone'), fileInput = $('#pubFile');
  dz.addEventListener('click', function (e) { if (e.target.tagName !== 'BUTTON') fileInput.click(); });
  dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('drag'); });
  dz.addEventListener('dragleave', function () { dz.classList.remove('drag'); });
  dz.addEventListener('drop', function (e) {
    e.preventDefault(); dz.classList.remove('drag');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener('change', function () { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

  function handleFile(file) {
    state.publishFile = file;
    var isVideo = /^video\//.test(file.type);
    var prev = $('#dzPreview'); prev.innerHTML = '';
    if (isVideo) {
      var v = document.createElement('video'); v.src = URL.createObjectURL(file); v.controls = true; prev.appendChild(v);
      state.publishCover = 'theme:aurora';
      // 提取首帧作封面
      try {
        var vc = document.createElement('video'); vc.preload = 'metadata'; vc.muted = true; vc.playsInline = true;
        var u = URL.createObjectURL(file);
        vc.onloadeddata = function () { try { vc.currentTime = Math.min(0.5, (vc.duration || 1) / 4); } catch (e) {} };
        vc.onseeked = function () {
          try {
            var c = document.createElement('canvas');
            var s = Math.min(1, 1000 / vc.videoWidth);
            c.width = Math.round(vc.videoWidth * s); c.height = Math.round(vc.videoHeight * s);
            c.getContext('2d').drawImage(vc, 0, 0, c.width, c.height);
            state.publishCover = c.toDataURL('image/jpeg', 0.7);
          } catch (e) {}
        };
        vc.src = u;
      } catch (e) {}
    } else {
      var img = document.createElement('img'); img.src = URL.createObjectURL(file); prev.appendChild(img);
    }
    var bar = document.createElement('div'); bar.className = 'dz-file-name';
    bar.innerHTML = '<span>' + esc(file.name) + ' · ' + (file.size / 1048576).toFixed(1) + ' MB</span><button type="button" title="移除">✕</button>';
    bar.querySelector('button').addEventListener('click', function (e) {
      e.stopPropagation(); state.publishFile = null; state.publishCover = null; fileInput.value = '';
      prev.hidden = true; $('#dropzoneInner').hidden = false;
    });
    prev.appendChild(bar); prev.hidden = false; $('#dropzoneInner').hidden = true;
  }

  function fileToDataUrl(file, maxDim, quality) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.onerror = reject; r.readAsDataURL(file);
    });
  }

  $('#publishForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!state.session) { toast('请先设置创作者名字。', true); return; }
    var title = $('#pubTitle').value.trim();
    if (!title) { toast('请输入作品标题。', true); return; }
    var cat = state.publishCat, file = state.publishFile;
    if (cat !== 'text' && !file) { toast('请选择要上传的文件。', true); return; }
    var btn = $('#pubSubmit'); btn.disabled = true; var orig = btn.innerHTML; btn.textContent = '发布中…';
    try {
      var coverData = null, videoData = null;
      if (file) {
        if (/^video\//.test(file.type)) {
          if (file.size > 100 * 1048576) { toast('视频文件超过 100 MB，本地版无法保存。', true); btn.disabled = false; btn.innerHTML = orig; return; }
          videoData = await fileToBase64(file);
          coverData = state.publishCover || 'theme:aurora';
        } else {
          coverData = await fileToDataUrl(file, 1200, 0.75);
        }
      } else {
        coverData = 'theme:' + GC_THEMES[Math.floor(Math.random() * GC_THEMES.length)];
      }
      var w = {
        id: Date.now(), title: title,
        description: $('#pubDesc').value.trim() || '',
        category: cat, tags: $('#pubTags').value.trim() || '',
        status: 'published', owner_name: state.session.name,
        cover_data: coverData, videoData: videoData,
        likes: 0, created_at: new Date().toISOString()
      };
      state.works.unshift(w); saveWorks();
      closeModal('#publishModal'); renderWorks(); renderStats();
      toast('你的作品已在艺境发布。');
      setTimeout(function () { $('#works').scrollIntoView({ behavior: 'smooth' }); }, 300);
    } catch (err) {
      toast('发布失败：' + (err && err.message ? err.message : '未知错误'), true);
    } finally { btn.disabled = false; btn.innerHTML = orig; }
  });

  /* ---------- 资料 ---------- */
  function renderProfile() {
    var p = state.profile, s = state.session;
    $('#profileName').textContent = (p && p.display_name) || (s && s.name) || '匿名策展人';
    $('#profileHeadline').textContent = (p && p.headline) || (s ? '艺境创作者' : '设置名字，在艺境占有一席之地。');
    $('#profileBio').textContent = (p && p.bio) || '你的故事、你的主张、你的收藏——都在这里。';
    $('#profileLocation').textContent = (p && p.location) || '— 所在地';
    var web = (p && p.website) || '';
    var webEl = $('#profileWebsite');
    if (web) { webEl.textContent = web; webEl.style.pointerEvents = 'auto'; webEl.onclick = function () { window.open(/^https?:/.test(web) ? web : 'https://' + web, '_blank'); }; }
    else { webEl.textContent = '— 网站'; webEl.onclick = null; }
    var img = $('#profileAvatar'), ph = $('#avatarPh');
    if (p && p.avatar_data) { img.src = p.avatar_data; img.hidden = false; ph.style.display = 'none'; }
    else { img.hidden = true; ph.style.display = ''; }
    $('#avatarEdit').hidden = !s;
  }
  function openProfile() {
    if (!state.session) { toast('请先设置创作者名字。', true); openModal('#authModal'); return; }
    var p = state.profile || {};
    $('#pfName').value = p.display_name || state.session.name || '';
    $('#pfHeadline').value = p.headline || ''; $('#pfBio').value = p.bio || '';
    $('#pfLocation').value = p.location || ''; $('#pfWebsite').value = p.website || '';
    openModal('#profileModal');
  }
  $('#profileForm').addEventListener('submit', function (e) {
    e.preventDefault();
    state.profile = {
      display_name: $('#pfName').value.trim() || null,
      headline: $('#pfHeadline').value.trim() || null,
      bio: $('#pfBio').value.trim() || null,
      location: $('#pfLocation').value.trim() || null,
      website: $('#pfWebsite').value.trim() || null,
      avatar_data: state.profile && state.profile.avatar_data
    };
    saveProfile(); renderProfile(); renderUser(); closeModal('#profileModal'); toast('资料已保存。');
  });
  $('#avatarEdit').addEventListener('click', function () { $('#avatarFile').click(); });
  $('#avatarFile').addEventListener('change', async function () {
    var f = this.files[0]; if (!f) return;
    try {
      var dataUrl = await fileToDataUrl(f, 320, 0.8);
      state.profile = state.profile || {}; state.profile.avatar_data = dataUrl;
      saveProfile(); renderProfile(); renderUser(); toast('头像已更新。');
    } catch (err) { toast('无法更新头像。', true); }
  });

  /* ---------- 登录（本地昵称） ---------- */
  $('#verifyCodeBtn').addEventListener('click', function () {
    var name = $('#localName').value.trim();
    if (!name) { $('#otpEmailErr').textContent = '请输入你的名字。'; return; }
    $('#otpEmailErr').textContent = '';
    state.session = { name: name };
    saveSession();
    closeModal('#authModal'); renderUser(); renderProfile();
    toast('欢迎来到艺境，' + name + '。');
  });
  $('#signOutBtn').addEventListener('click', function () {
    state.session = null; saveSession(); renderUser(); renderProfile(); toast('已退出登录。');
  });

  /* ---------- 弹窗 ---------- */
  function openModal(sel) { var m = $(sel); m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeModal(sel) { var m = $(sel); m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); if (!$$('.modal.open').length) document.body.style.overflow = ''; }
  $$('.modal').forEach(function (m) {
    $$('[data-close]', m).forEach(function (el) { el.addEventListener('click', function () { closeModal('#' + m.id); }); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var open = $('.modal.open'); if (open) closeModal('#' + open.id); } });

  /* ---------- 交互 ---------- */
  $('#signInBtn').addEventListener('click', function () { openModal('#authModal'); });
  $('#publishBtn').addEventListener('click', openPublish);
  $('#editProfileBtn').addEventListener('click', openProfile);
  $$('[data-open-publish]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); openPublish(); }); });
  $('#filters').addEventListener('click', function (e) {
    var b = e.target.closest('.filter'); if (!b) return;
    $$('.filter').forEach(function (x) { x.classList.remove('active'); });
    b.classList.add('active'); state.filter = b.dataset.cat; renderWorks();
  });
  $('#sortSel').addEventListener('change', function () { state.sort = this.value; renderWorks(); });

  var nav = $('#nav');
  window.addEventListener('scroll', function () { nav.classList.toggle('scrolled', window.scrollY > 30); }, { passive: true });

  /* 轻视差（尊重 reduced-motion） */
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reducedMotion) {
    var heroTitle = $('.hero-title');
    var parallaxTick = false;
    window.addEventListener('scroll', function () {
      if (parallaxTick) return;
      parallaxTick = true;
      requestAnimationFrame(function () {
        parallaxTick = false;
        var y = window.scrollY;
        if (y < 1000 && heroTitle) heroTitle.style.transform = 'translateY(' + Math.min(y * 0.08, 60) + 'px)';
      });
    }, { passive: true });
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(function (el) { io.observe(el); });
  var navIo = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) $$('.nav-links a').forEach(function (a) {
        a.classList.toggle('active', (a.getAttribute('href') || '') === '#' + en.target.id);
      });
    });
  }, { threshold: 0.3 });
  ['works', 'about', 'archive', 'contact'].forEach(function (id) { var el = document.getElementById(id); if (el) navIo.observe(el); });

  /* ---------- 启动 ---------- */
  renderUser(); renderProfile(); renderStats(); renderWorks();
  var loader = $('#loader');
  if (loader) loader.classList.add('done');
})();
