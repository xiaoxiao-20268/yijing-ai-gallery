/* ============================================================
   艺境 — GitHub Pages 静态版（仓库存储版）
   作品直接提交进 GitHub 仓库：
   - 文件 → media/ 目录（Contents API 单文件提交）
   - 索引 → works.json（每次发布/删除后整包更新）
   - GitHub Token 仅保存在「你的浏览器」localStorage，绝不写进仓库
   - 访客无需 Token：正常浏览，赞赏记录在本机
   ============================================================ */
(function () {
  'use strict';

  var GH = {
    owner: 'xiaoxiao-20268',
    repo: 'yijing-ai-gallery',
    branch: 'main'
  };
  var REPO_API = '/repos/' + GH.owner + '/' + GH.repo;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var KEY = { session: 'yijing_session_v2', token: 'yijing_gh_token', liked: 'yijing_liked_ids_v2' };
  function lsGet(k, def) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* works.json 拉取失败时的兜底种子 */
  var SEED = [
    { id: 1, title: '清醒绽放', owner_name: '艺境策展', description: '一场关于指数生长与柔光的实验。生成形态如光合记忆般层层展开。', category: 'image', tags: '生成艺术,花卉,扩散', cover: 'theme:nebula', likes: 128, created_at: '2026-11-20T10:00:00Z' },
    { id: 2, title: '静谧之间', owner_name: '艺境策展', description: '以晨雾的色调绘就极简地平线。一场关于克制的练习。', category: 'image', tags: '风景,极简,超现实', cover: 'theme:dune', likes: 96, created_at: '2026-11-18T10:00:00Z' },
    { id: 3, title: '柔软机械', owner_name: '艺境策展', description: '铬金属如织物般流动。一场关于有机与制造之间边界消弭的沉思。', category: 'image', tags: '铬金属,抽象,形态', cover: 'theme:orbit', likes: 211, created_at: '2026-11-15T10:00:00Z' },
    { id: 4, title: '信号花园', owner_name: '艺境策展', description: '递归的图案组织成一座鲜活的网格，每个单元都与邻居彼此呼应。', category: 'image', tags: '图案,生成艺术,故障美学', cover: 'theme:grid', likes: 74, created_at: '2026-11-12T10:00:00Z' },
    { id: 5, title: '余像 第七号', owner_name: '艺境策展', description: '光记得运动的形状。长曝光被译成纯粹的渐变。', category: 'image', tags: '光,运动,抽象', cover: 'theme:wave', likes: 163, created_at: '2026-11-10T10:00:00Z' },
    { id: 6, title: '关于合成梦境的札记', owner_name: '艺境策展', description: '机器并不想象。它只是重组我们已做过的梦，再以比记忆更陌生的模样交还。一篇关于生成时代作者身份的简短宣言。', category: 'text', tags: '随笔,宣言,文字', cover: 'theme:nebula', likes: 88, created_at: '2026-11-08T10:00:00Z' },
    { id: 7, title: '提示词即媒介', owner_name: '艺境策展', description: '提示词不是指令，而是一份乐谱。模型是乐队，图像则是永不重复的演出。', category: 'text', tags: '随笔,理论,文字', cover: 'theme:dune', likes: 132, created_at: '2026-11-05T10:00:00Z' },
    { id: 8, title: '色彩研究', owner_name: '艺境策展', description: '一场没有主体的色彩探究。六种色相在同一表面上彼此协商。', category: 'image', tags: '色彩,渐变,研究', cover: 'theme:aurora', likes: 105, created_at: '2026-11-01T10:00:00Z' }
  ];

  var toastTimer;
  function toast(msg, isErr) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 4200);
  }
  function fmtDate(s) {
    try { var d = new Date(s); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); }
    catch (e) { return ''; }
  }

  var state = {
    session: lsGet(KEY.session, null),
    works: SEED.slice(),
    filter: 'all', sort: 'new', currentWork: null,
    publishCat: 'image', publishFile: null, publishCover: null
  };

  /* ============================================================
     GitHub REST 封装
     ============================================================ */
  function ghToken() { return localStorage.getItem(KEY.token) || ''; }
  function isOwner() { return !!(state.session && ghToken()); }

  async function ghApi(path, opts) {
    opts = opts || {};
    var res = await fetch('https://api.github.com' + path, {
      method: opts.method || 'GET',
      headers: {
        'Authorization': 'Bearer ' + ghToken(),
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    if (!res.ok) {
      var msg = 'GitHub API ' + res.status;
      try { var j = await res.json(); if (j.message) msg = j.message; } catch (e) {}
      var err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  /* 提交单个文件（base64）到仓库 */
  async function commitFile(path, b64, message) {
    var body = { message: message, content: b64, branch: GH.branch };
    var res = await ghApi(REPO_API + '/contents/' + path, { method: 'PUT', body: body });
    return { sha: res.content && res.content.sha, commit: res.commit && res.commit.sha };
  }

  /* 删除仓库文件 */
  async function deleteFile(path, sha, message) {
    try {
      await ghApi(REPO_API + '/contents/' + path, {
        method: 'DELETE',
        body: { message: message, sha: sha, branch: GH.branch }
      });
    } catch (e) { /* 文件已不存在时忽略 */ }
  }

  /* 读取 works.json（带 sha，用于更新） */
  async function getWorksJson() {
    var j = await ghApi(REPO_API + '/contents/works.json?ref=' + GH.branch);
    var bytes = Uint8Array.from(atob((j.content || '').replace(/\n/g, '')), function (c) { return c.charCodeAt(0); });
    var txt = new TextDecoder('utf-8').decode(bytes);
    var arr;
    try { arr = JSON.parse(txt); } catch (e) { arr = []; }
    return { sha: j.sha, list: Array.isArray(arr) ? arr : [] };
  }

  /* 整包更新 works.json（409 冲突时重拉一次再试） */
  async function saveWorksJson(list, message) {
    for (var attempt = 0; attempt < 2; attempt++) {
      try {
        var cur = await getWorksJson();
        var body = { message: message, content: btoa(unescape(encodeURIComponent(JSON.stringify(list, null, 2)))), branch: GH.branch, sha: cur.sha };
        var res = await ghApi(REPO_API + '/contents/works.json', { method: 'PUT', body: body });
        return res;
      } catch (e) {
        if (e.status === 409 && attempt === 0) continue;
        throw e;
      }
    }
  }

  function mediaUrl(entry, field) {
    var v = entry[field];
    return (v && v.indexOf('media/') === 0) ? (v + '?t=' + (entry.updated_at || entry.created_at || '')) : v;
  }

  /* ============================================================
     数据加载 — works.json 为唯一真源
     ============================================================ */
  async function loadWorks() {
    var data = null;
    try {
      var res = await fetch('works.json?t=' + Date.now(), { cache: 'no-store' });
      if (res.ok) data = await res.json();
    } catch (e) { /* 本地 file:// 预览时走 SEED */ }
    state.works = (Array.isArray(data) && data.length) ? data : SEED.slice();
    renderStats(); renderWorks();
  }

  function likedSet() { return lsGet(KEY.liked, {}); }
  function isLiked(id) { return !!likedSet()[String(id)]; }
  function displayLikes(w) { return (Number(w.likes) || 0) + (isLiked(w.id) ? 1 : 0); }

  /* ---------- 用户 ---------- */
  function renderUser() {
    var s = state.session;
    var chip = $('#userChip'), signBtn = $('#signInBtn');
    if (s && s.name) {
      chip.hidden = false; if (signBtn) signBtn.style.display = 'none';
      $('#navName').textContent = s.name + (isOwner() ? ' ·管理员' : '');
      $('#editProfileBtn').textContent = '编辑资料';
    } else {
      chip.hidden = true; if (signBtn) signBtn.style.display = '';
    }
  }

  /* ---------- 统计 ---------- */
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
    var coverUrl = mediaUrl(w, 'cover');
    if (coverUrl && /^(media\/|\.\?\/|https?:)/.test(coverUrl) && coverUrl.indexOf('theme:') !== 0) {
      return '<img src="' + esc(coverUrl) + '" alt="' + esc(w.title) + '" loading="lazy" />';
    }
    if (/^data:image/.test(coverUrl || '')) {
      return '<img src="' + esc(coverUrl) + '" alt="' + esc(w.title) + '" loading="lazy" />';
    }
    var theme = (w.cover || 'theme:nebula').replace('theme:', '');
    var safe = GC_THEMES.indexOf(theme) >= 0 ? theme : 'nebula';
    var label = String(w.tags || '生成艺术').split(',')[0].trim().toUpperCase().slice(0, 22);
    return '<div class="gen-cover gc-' + safe + (detailMode ? ' detail-cover' : '') + '"><span>' + esc(label) + '</span></div>';
  }

  function filteredWorks() {
    var arr = state.works.filter(function (w) { return state.filter === 'all' ? true : w.category === state.filter; });
    if (state.sort === 'likes') arr.sort(function (a, b) { return displayLikes(b) - displayLikes(a); });
    else if (state.sort === 'title') arr.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    else arr.sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
    return arr;
  }

  /* ---------- 渲染层（粗野主义，与云端版一致） ---------- */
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
          '<div class="work-meta mono">' + esc(author) + ' · ♥ ' + displayLikes(w) + '</div>' +
          (tags.length ? '<div class="work-tags mono">' + tags.map(function (t) { return '#' + esc(t); }).join('  ') + '</div>' : '') +
          '</div></article>';
      }

      var media = '<div class="work-media"><span class="work-num">' + num +
        (w.category === 'video' ? ' / ▶' : '') + '</span>' +
        coverMarkup(w) +
        (w.category === 'video' ? '<span class="play-mark">▶</span>' : '') +
        '</div>';
      return '<article class="work' + (w.category === 'video' ? ' play' : '') + '" data-id="' + w.id + '">' + media +
        '<div class="work-info"><h3>' + esc(w.title) + '</h3>' +
        '<div class="work-meta mono">' + esc(author) + ' · ' +
        (w.category === 'video' ? '影像' : '图像') + ' · ♥ ' + displayLikes(w) + '</div>' +
        (desc ? '<p class="work-desc">' + esc(desc) + (desc.length >= 90 ? '…' : '') + '</p>' : '') +
        (tags.length ? '<div class="work-tags mono">' + tags.map(function (t) { return '#' + esc(t); }).join('  ') + '</div>' : '') +
        '</div></article>';
    }).join('');
    $$('.work', grid).forEach(function (card) {
      card.addEventListener('click', function () {
        var w = state.works.filter(function (x) { return String(x.id) === String(card.dataset.id); })[0];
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
        var w = state.works.filter(function (x) { return String(x.id) === String(item.dataset.id); })[0];
        if (w) state.currentWork = w;
      });
    });
  }

  /* ---------- 详情 ---------- */
  function openDetail(w) {
    state.currentWork = w;
    var media = $('#detailMedia');
    var coverUrl = mediaUrl(w, 'cover');
    if (w.category === 'text') {
      media.innerHTML = '<div style="align-self:stretch;display:flex;flex-direction:column;justify-content:center;padding:clamp(30px,4.5vw,64px);color:var(--bg)">' +
        '<div style="font-family:var(--display);font-size:58px;line-height:.5;color:var(--accent);margin-bottom:22px">“</div>' +
        '<div style="font-size:clamp(17px,2vw,26px);line-height:1.75;white-space:pre-wrap">' + esc(w.description || '') + '</div></div>';
    } else if (w.media && w.category === 'video') {
      media.innerHTML = '<img src="' + esc(coverUrl) + '" alt="' + esc(w.title) + '" />';
      var vb = document.createElement('button');
      vb.className = 'btn btn-solid'; vb.textContent = '▶ 播放视频'; vb.style.margin = '16px';
      vb.style.fontWeight = '700'; vb.style.border = 'var(--line)'; vb.style.padding = '10px 18px';
      vb.style.color = 'var(--ink)'; vb.style.background = 'var(--accent)'; vb.style.cursor = 'pointer';
      vb.addEventListener('click', function () {
        media.innerHTML = '<video src="' + esc(mediaUrl(w, 'media')) + '" controls autoplay playsinline></video>';
      });
      media.appendChild(vb);
    } else if (coverUrl && coverUrl.indexOf('theme:') !== 0) {
      media.innerHTML = '<img src="' + esc(coverUrl) + '" alt="' + esc(w.title) + '" />';
    } else {
      media.innerHTML = coverMarkup(w, true).replace('class="gen-cover ', 'class="detail-cover gen-cover ');
    }
    var catLabel = w.category === 'image' ? '图像' : w.category === 'video' ? '影像' : '文字';
    $('#detailCat').textContent = (catLabel || '图像').toUpperCase();
    $('#detailTitle').textContent = w.title;
    $('#detailMeta').textContent = '作者 ' + (w.owner_name || '艺境策展') + ' · ' + (catLabel || '图像') + ' · ' + displayLikes(w) + ' 次赞赏';
    $('#detailDesc').textContent = w.description || '暂无描述。';
    var tags = String(w.tags || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    $('#detailTags').innerHTML = tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
    $('#detailDate').textContent = fmtDate(w.created_at);
    $('#likeCount').textContent = displayLikes(w);
    $('#likeBtn').classList.toggle('liked', isLiked(w.id));
    var canDelete = isOwner() && w.owner_name === state.session.name;
    $('#deleteBtn').hidden = !canDelete;
    openModal('#detailModal');
  }

  /* ---------- 赞赏（访客本机生效） ---------- */
  $('#likeBtn').addEventListener('click', function () {
    var w = state.currentWork; if (!w) return;
    if (isLiked(w.id)) { toast('你已经赞赏过这件作品了。'); return; }
    if (!state.session) { toast('请先设置创作者名字。', true); openModal('#authModal'); return; }
    var liked = likedSet(); liked[String(w.id)] = 1; lsSet(KEY.liked, liked);
    $('#likeCount').textContent = displayLikes(w);
    this.classList.add('liked');
    renderStats(); renderWorks();
    toast('感谢你的赞赏（记录在本机）。');
  });

  /* ---------- 删除（管理员：文件 + 索引一并进仓库） ---------- */
  $('#deleteBtn').addEventListener('click', async function () {
    var w = state.currentWork; if (!w) return;
    if (!isOwner()) { toast('需要管理员 Token 才能删除。', true); return; }
    if (!confirm('确定删除《' + w.title + '》吗？将从 GitHub 仓库中移除。')) return;
    var btn = this; btn.disabled = true; btn.textContent = '删除中…';
    try {
      if (w.media && w.media.indexOf('media/') === 0) await deleteFile(w.media, w.media_sha, 'delete: ' + w.title);
      var coverUrl = (w.cover || '');
      if (w.cover_sha && coverUrl.indexOf('media/') === 0) await deleteFile(coverUrl, w.cover_sha, 'delete cover: ' + w.title);
      var cur = await getWorksJson();
      var list = cur.list.filter(function (x) { return String(x.id) !== String(w.id); });
      await saveWorksJson(list, 'delete work: ' + w.title);
      closeModal('#detailModal');
      await loadWorks();
      toast('作品已从仓库删除。');
    } catch (e) {
      toast('删除失败：' + e.message, true);
    } finally { btn.disabled = false; btn.textContent = '删除这件作品'; }
  });

  /* ============================================================
     发布（管理员：文件提交进仓库）
     ============================================================ */
  function openPublish() {
    if (!state.session) { toast('请先设置创作者名字。', true); openModal('#authModal'); return; }
    if (!ghToken()) { toast('上传需要 GitHub Token（登录时填入）。', true); openModal('#authModal'); return; }
    resetPublishForm(); openModal('#publishModal');
  }
  function resetPublishForm() {
    $('#pubTitle').value = ''; $('#pubDesc').value = ''; $('#pubTags').value = '';
    $('#pubFile').value = ''; state.publishFile = null; state.publishCover = null;
    setPublishCat('image');
    $('#dzPreview').hidden = true; $('#dropzoneInner').hidden = false;
    $('#dzSub').textContent = 'JPG / PNG / WEBP ≤ 10 MB · MP4 ≤ 30 MB';
  }
  function setPublishCat(cat) {
    state.publishCat = cat;
    $$('.cat-opt').forEach(function (b) { b.classList.toggle('active', b.dataset.cat === cat); });
    var hint = $('#mediaHint'), sub = $('#dzSub');
    if (cat === 'text') { hint.textContent = '（可选——无需文件）'; sub.textContent = '文字作品会自动排版，文件可选。'; $('#pubFile').accept = 'image/*'; }
    else if (cat === 'video') { hint.textContent = '（视频 ≤ 30 MB）'; sub.textContent = '上传 MP4 / MOV / WEBM · 最大 30 MB'; $('#pubFile').accept = 'video/*'; }
    else { hint.textContent = '（图像 ≤ 10 MB）'; sub.textContent = 'JPG、PNG、WEBP 或 GIF · 最大 10 MB'; $('#pubFile').accept = 'image/*'; }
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
      state.publishCover = null;
      /* 抽帧作封面 */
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
            state.publishCover = c.toDataURL('image/jpeg', 0.72);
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

  /* ---------- 压缩工具 ---------- */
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
  /* 逐级压缩到 700KB 以内（仓库友好） */
  async function compressImage(file) {
    var steps = [[1400, 0.8], [1100, 0.75], [850, 0.7], [640, 0.65]];
    var last = '';
    for (var i = 0; i < steps.length; i++) {
      last = await fileToDataUrl(file, steps[i][0], steps[i][1]);
      if (last.length < 950000) return last;
    }
    return last;
  }
  function dataUrlB64(dataUrl) { return dataUrl.split(',')[1]; }

  $('#publishForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!isOwner()) { toast('需要 GitHub Token 才能上传。', true); openModal('#authModal'); return; }
    var title = $('#pubTitle').value.trim();
    if (!title) { toast('请输入作品标题。', true); return; }
    var cat = state.publishCat, file = state.publishFile;
    if (cat !== 'text' && !file) { toast('请选择要上传的文件。', true); return; }
    if (cat === 'image' && file && file.size > 10 * 1048576) { toast('图片超过 10 MB。', true); return; }
    if (cat === 'video' && file && file.size > 30 * 1048576) { toast('视频超过 30 MB（GitHub 单次提交限制）。', true); return; }

    var btn = $('#pubSubmit'); btn.disabled = true; var orig = btn.innerHTML;
    try {
      var entry = {
        id: Date.now(), title: title,
        description: $('#pubDesc').value.trim() || '',
        category: cat, tags: $('#pubTags').value.trim() || '',
        owner_name: state.session.name,
        cover: 'theme:' + GC_THEMES[Math.floor(Math.random() * GC_THEMES.length)],
        likes: 0, created_at: new Date().toISOString()
      };

      if (cat === 'image' && file) {
        btn.textContent = '压缩中…';
        var dataUrl = await compressImage(file);
        var name = 'media/w' + entry.id + '.jpg';
        btn.textContent = '提交封面到 GitHub…';
        var r1 = await commitFile(name, dataUrlB64(dataUrl), 'work: ' + title);
        entry.cover = name; entry.cover_sha = r1.sha;
      } else if (cat === 'video' && file) {
        btn.textContent = '读取视频…';
        var vb64 = dataUrlB64(await new Promise(function (resolve, reject) {
          var r = new FileReader(); r.onload = function () { resolve(r.result); }; r.onerror = reject; r.readAsDataURL(file);
        }));
        var ext = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'mp4';
        var vname = 'media/w' + entry.id + '.' + ext;
        btn.textContent = '提交视频到 GitHub（大文件需等待）…';
        var r2 = await commitFile(vname, vb64, 'work video: ' + title);
        entry.media = vname; entry.media_sha = r2.sha;
        if (state.publishCover && /^data:image/.test(state.publishCover)) {
          btn.textContent = '提交视频封面…';
          var pname = 'media/w' + entry.id + 'p.jpg';
          var r3 = await commitFile(pname, dataUrlB64(state.publishCover), 'video cover: ' + title);
          entry.cover = pname; entry.cover_sha = r3.sha;
        }
      } else if (file) {
        /* 文字类附图 */
        btn.textContent = '压缩中…';
        var du = await compressImage(file);
        var n2 = 'media/w' + entry.id + '.jpg';
        btn.textContent = '提交附图…';
        var r4 = await commitFile(n2, dataUrlB64(du), 'work attach: ' + title);
        entry.cover = n2; entry.cover_sha = r4.sha;
      }

      btn.textContent = '更新作品索引…';
      var cur = await getWorksJson();
      cur.list.unshift(entry);
      await saveWorksJson(cur.list, 'publish: ' + title);

      closeModal('#publishModal');
      state.works.unshift(entry);
      renderStats(); renderWorks();
      toast('已提交到 GitHub 仓库，约 1 分钟后全网可见。');
      setTimeout(function () { $('#works').scrollIntoView({ behavior: 'smooth' }); }, 300);
    } catch (err) {
      toast('发布失败：' + (err && err.message ? err.message : '未知错误'), true);
    } finally { btn.disabled = false; btn.innerHTML = orig; }
  });

  /* ============================================================
     资料（本机保存）
     ============================================================ */
  function renderProfile() {
    var p = lsGet('yijing_profile_v2', null), s = state.session;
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
    var p = lsGet('yijing_profile_v2', null) || {};
    $('#pfName').value = p.display_name || state.session.name || '';
    $('#pfHeadline').value = p.headline || ''; $('#pfBio').value = p.bio || '';
    $('#pfLocation').value = p.location || ''; $('#pfWebsite').value = p.website || '';
    openModal('#profileModal');
  }
  $('#profileForm').addEventListener('submit', function (e) {
    e.preventDefault();
    lsSet('yijing_profile_v2', {
      display_name: $('#pfName').value.trim() || null,
      headline: $('#pfHeadline').value.trim() || null,
      bio: $('#pfBio').value.trim() || null,
      location: $('#pfLocation').value.trim() || null,
      website: $('#pfWebsite').value.trim() || null,
      avatar_data: (lsGet('yijing_profile_v2', null) || {}).avatar_data
    });
    renderProfile(); renderUser(); closeModal('#profileModal'); toast('资料已保存。');
  });
  $('#avatarEdit').addEventListener('click', function () { $('#avatarFile').click(); });
  $('#avatarFile').addEventListener('change', async function () {
    var f = this.files[0]; if (!f) return;
    try {
      var dataUrl = await fileToDataUrl(f, 320, 0.8);
      var p = lsGet('yijing_profile_v2', null) || {}; p.avatar_data = dataUrl;
      lsSet('yijing_profile_v2', p);
      renderProfile(); toast('头像已更新。');
    } catch (err) { toast('无法更新头像。', true); }
  });

  /* ============================================================
     认领现场（名字 + 可选 GitHub Token）
     ============================================================ */
  $('#verifyCodeBtn').addEventListener('click', async function () {
    var name = $('#localName').value.trim();
    var tok = $('#ghTokenInput').value.trim();
    var errEl = $('#otpEmailErr');
    errEl.textContent = '';
    if (!name) { errEl.textContent = '请输入你的名字。'; return; }
    var btn = this; btn.disabled = true; btn.textContent = '验证中…';
    try {
      if (tok) {
        localStorage.setItem(KEY.token, tok);
        var me = await ghApi('/user');
        var repo = await ghApi(REPO_API);
        if (!(repo.permissions && repo.permissions.push)) throw new Error('该 Token 对仓库无推送权限');
        state.session = { name: name, login: me.login };
        toast('管理员验证通过：' + me.login);
      } else {
        localStorage.removeItem(KEY.token);
        state.session = { name: name };
        toast('欢迎来到艺境，' + name + '。');
      }
      lsSet(KEY.session, state.session);
      closeModal('#authModal'); renderUser(); renderProfile();
    } catch (e) {
      localStorage.removeItem(KEY.token);
      errEl.textContent = 'Token 验证失败：' + e.message;
    } finally { btn.disabled = false; btn.textContent = '认领现场 →'; }
  });
  $('#signOutBtn').addEventListener('click', function () {
    state.session = null; lsSet(KEY.session, null); renderUser(); renderProfile(); toast('已退出登录（Token 仍保存在本机）。');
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
  loadWorks();
  var loader = $('#loader');
  if (loader) loader.classList.add('done');
})();
