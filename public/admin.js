(function () {
  'use strict';

  // ---------- Сжатие фото в браузере ----------
  // Делает 3 копии (480, 960, 1600 px по ширине). Перерисовка через canvas удаляет EXIF и GPS.
  var SIZES = [480, 960, 1600];
  function loadImage(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return viaImg(file); });
    }
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (ok, fail) {
      var url = URL.createObjectURL(file); var im = new Image();
      im.onload = function () { ok(im); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); };
      im.onerror = function () { URL.revokeObjectURL(url); fail(new Error('Браузер не смог открыть файл. Сохраните фото как JPG и попробуйте снова.')); };
      im.src = url;
    });
  }
  function toBlob(canvas, quality) {
    return new Promise(function (ok) {
      canvas.toBlob(function (b) {
        if (b && b.type === 'image/webp') return ok(b);
        canvas.toBlob(function (j) { ok(j); }, 'image/jpeg', quality); // Safari не умеет WebP
      }, 'image/webp', quality);
    });
  }
  function shrink(file) {
    if (file.size > 40 * 1024 * 1024) return Promise.reject(new Error('Файл больше 40 МБ'));
    return loadImage(file).then(function (img) {
      var W = img.width || img.naturalWidth, H = img.height || img.naturalHeight;
      if (W < 600 || H < 400) { if (!(H >= 600 && W >= 400)) throw new Error('Фото слишком маленькое: нужно минимум 600×400'); }
      var out = {};
      return SIZES.reduce(function (p, w) {
        return p.then(function () {
          var tw = Math.min(w, W), th = Math.round(H * tw / W);
          var c = document.createElement('canvas'); c.width = tw; c.height = th;
          var ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 0, 0, tw, th);
          var tryQ = function (q) { return toBlob(c, q).then(function (b) { if (!b) throw new Error('Не удалось сжать фото'); return b.size > 1800 * 1024 && q > 0.45 ? tryQ(q - 0.15) : b; }); };
          return tryQ(0.82).then(function (b) { out[w] = b; });
        });
      }, Promise.resolve()).then(function () { if (img.close) img.close(); return out; });
    });
  }
  window.blShrink = shrink;

  // Настройки: фото основательницы и главной сжимаются перед отправкой
  var sform = document.querySelector('form[action="/admin/settings"]');
  if (sform && window.DataTransfer) {
    sform.addEventListener('submit', function (e) {
      if (sform.dataset.ready) return;
      var inputs = ['hero', 'founder'].map(function (n) { return sform.querySelector('input[type=file][name="' + n + '"]'); })
        .filter(function (i) { return i && i.files && i.files.length; });
      if (!inputs.length) return;
      e.preventDefault();
      var btn = sform.querySelector('button[type=submit]'); if (btn) { btn.disabled = true; btn.textContent = 'Сжимаем фото…'; }
      inputs.reduce(function (p, inp) {
        return p.then(function () {
          return shrink(inp.files[0]).then(function (parts) {
            SIZES.forEach(function (w) {
              var dt = new DataTransfer(); dt.items.add(new File([parts[w]], inp.name + '-' + w, { type: parts[w].type }));
              var h = document.createElement('input'); h.type = 'file'; h.name = inp.name + '_' + w; h.hidden = true; h.files = dt.files; sform.appendChild(h);
            });
            inp.removeAttribute('name');
          });
        });
      }, Promise.resolve()).then(function () { sform.dataset.ready = '1'; sform.submit(); })
        .catch(function (err) { alert(err.message); if (btn) { btn.disabled = false; btn.textContent = 'Сохранить'; } });
    });
  }

  // Подтверждение опасных действий
  document.querySelectorAll('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) { if (!window.confirm(f.dataset.confirm)) e.preventDefault(); });
  });
  document.querySelectorAll('[data-confirm-btn]').forEach(function (b) {
    b.addEventListener('click', function (e) { if (!window.confirm(b.dataset.confirmBtn)) e.preventDefault(); });
  });
  document.querySelectorAll('[data-autosubmit]').forEach(function (el) {
    el.addEventListener('change', function () { el.form && el.form.submit(); });
  });

  // Счётчики символов
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var c = document.querySelector('.counter[data-for="' + el.id + '"]');
    if (!c) return;
    var upd = function () { c.textContent = el.value.length + ' / ' + el.maxLength; c.classList.toggle('over', el.value.length > el.maxLength * 0.95); };
    el.addEventListener('input', upd); upd();
  });

  // Вкладки RU / EN
  document.querySelectorAll('.lang-tabs').forEach(function (tabs) {
    var panel = tabs.parentElement;
    tabs.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        tabs.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
        panel.querySelectorAll('.lang-pane').forEach(function (p) { p.hidden = p.dataset.pane !== b.dataset.lang; });
      });
    });
    // если ошибка в EN-полях - открыть EN
    if (panel.querySelector('[data-pane="en"] .has-err')) tabs.querySelector('[data-lang="en"]').click();
  });

  // Форма виллы: поля продажи/аренды, предупреждение о несохранённых изменениях, SEO-превью
  var vform = document.querySelector('.vform');
  if (vform) {
    vform.querySelectorAll('input[name=deal_type]').forEach(function (r) {
      r.addEventListener('change', function () { vform.dataset.deal = r.value; serp(); });
    });
    var dirty = false;
    vform.addEventListener('input', function () { dirty = true; });
    vform.addEventListener('submit', function () {
      dirty = false;
      // перейти к первой ошибке браузерной проверки нет - проверка на сервере с понятными сообщениями
    });
    window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    var first = vform.querySelector('.has-err input, .has-err textarea, .has-err select');
    if (first) first.focus();

    var $ = function (n) { return vform.querySelector('[name="' + n + '"]'); };
    var serpBox = vform.querySelector('.serp');
    var serp = function () {
      if (!serpBox) return;
      var deal = vform.dataset.deal === 'rent' ? '/ru/arenda-vill/' : '/ru/prodazha-vill/';
      var base = document.querySelector('.slug-base'); if (base) base.textContent = deal;
      var slug = $('slug').value || '…';
      serpBox.querySelector('.serp-url').textContent = location.host + deal + slug + '/';
      serpBox.querySelector('.serp-title').textContent = ($('seo_title_ru').value || $('title_ru').value || 'Название виллы') + (($('seo_title_ru').value) ? '' : ' · BaliLocal');
      var d = $('seo_desc_ru').value || $('summary_ru').value || $('description_ru').value || 'Описание появится здесь.';
      serpBox.querySelector('.serp-desc').textContent = d.length > 160 ? d.slice(0, 157) + '…' : d;
    };
    ['slug', 'seo_title_ru', 'title_ru', 'seo_desc_ru', 'summary_ru', 'description_ru'].forEach(function (n) { var el = $(n); if (el) el.addEventListener('input', serp); });
    serp();

    // подсказки районов
    fetch('/admin/api/areas', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
      var dl = document.getElementById('areas');
      if (dl) dl.innerHTML = list.map(function (a) { var o = document.createElement('option'); o.value = a; return o.outerHTML; }).join('');
    }).catch(function () {});
  }

  // Фото
  var box = document.getElementById('photos');
  if (!box) return;
  var villa = box.dataset.villa;
  var csrf = box.dataset.csrf;
  var list = box.querySelector('.photos');
  var status = box.querySelector('.upload-status');
  var input = box.querySelector('input[type=file]');
  var drop = box.querySelector('.drop');

  function api(url, body, isForm) {
    return fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: isForm ? { 'X-CSRF-Token': csrf } : { 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
      body: isForm ? body : JSON.stringify(body || {}),
    }).then(function (r) { return r.json().catch(function () { return { error: 'Ошибка сервера (' + r.status + ')' }; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Ошибка'); return j; }); });
  }
  function esc(s) { var d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }
  function toast(msg) { var t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200); }

  function renderPhotos(photos) {
    var hasCover = photos.some(function (p) { return p.is_cover; });
    list.innerHTML = photos.map(function (p, i) {
      var cover = p.is_cover || (!hasCover && i === 0);
      return '<li class="photo' + (cover ? ' is-cover' : '') + '" draggable="true" data-id="' + p.id + '">' +
        '<img src="' + p.src + '" alt="">' + (cover ? '<span class="cover-tag">Обложка</span>' : '') +
        '<div class="photo-tools"><button type="button" class="btn btn-xs" data-cover="' + p.id + '"' + (cover ? ' disabled' : '') + '>Сделать обложкой</button>' +
        '<button type="button" class="btn btn-xs btn-danger" data-del="' + p.id + '" aria-label="Удалить фото">Удалить</button></div>' +
        '<label class="alt"><span>Описание фото (alt)</span><input data-alt="ru" data-id="' + p.id + '" value="' + esc(p.alt_ru) + '" placeholder="Например: гостиная с выходом к бассейну"></label>' +
        '<label class="alt"><span>Alt (EN)</span><input data-alt="en" data-id="' + p.id + '" value="' + esc(p.alt_en) + '"></label>' +
        '<span class="move"><button type="button" class="btn btn-xs" data-move="-1" aria-label="Переместить левее">←</button><button type="button" class="btn btn-xs" data-move="1" aria-label="Переместить правее">→</button></span></li>';
    }).join('');
    var h = box.querySelector('h2 .small'); if (h) h.textContent = '(' + photos.length + ')';
    var none = box.querySelector('.no-photos'); if (none) none.hidden = photos.length > 0;
  }

  function uploadFiles(files) {
    if (!files || !files.length) return;
    var arr = Array.prototype.slice.call(files, 0, 20);
    var results = []; var done = 0; var lastPhotos = null;
    input.value = '';
    function show(extra) {
      status.innerHTML = results.map(function (r) { return '<span class="' + (r.ok ? 'good' : 'bad') + '">' + esc(r.name) + ': ' + (r.ok ? 'загружено' : esc(r.error)) + '</span>'; }).join('') +
        (extra ? '<span>' + extra + '</span>' : '');
    }
    // По 3 фото за запрос
    var batches = []; for (var i = 0; i < arr.length; i += 3) batches.push(arr.slice(i, i + 3));
    show('Подготовка ' + arr.length + ' фото…');
    batches.reduce(function (p, batch) {
      return p.then(function () {
        var fd = new FormData(); var n = 0;
        return batch.reduce(function (q, f) {
          return q.then(function () {
            return shrink(f).then(function (parts) {
              SIZES.forEach(function (w) { fd.append('p' + n + '_' + w, parts[w], 'p' + w); });
              fd.append('p' + n + '_name', f.name); n++;
            }).catch(function (e) { results.push({ name: f.name, ok: false, error: e.message }); });
          });
        }, Promise.resolve()).then(function () {
          if (!n) return;
          fd.append('count', String(n));
          show('Загружаем… ' + done + ' из ' + arr.length);
          return api('/admin/villas/' + villa + '/photos', fd, true).then(function (j) {
            results = results.concat(j.results); lastPhotos = j.photos; renderPhotos(j.photos);
          }).catch(function (e) { batch.forEach(function (f) { results.push({ name: f.name, ok: false, error: e.message }); }); });
        }).then(function () { done += batch.length; show(done < arr.length ? 'Загружаем… ' + done + ' из ' + arr.length : ''); });
      });
    }, Promise.resolve()).then(function () { show(''); if (lastPhotos) renderPhotos(lastPhotos); });
  }
  input.addEventListener('change', function () { uploadFiles(input.files); });
  ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { if (e.dataTransfer && e.dataTransfer.types.indexOf('Files') > -1) { e.preventDefault(); drop.classList.add('is-over'); } }); });
  ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('is-over'); }); });
  drop.addEventListener('drop', function (e) { if (e.dataTransfer.files.length) { e.preventDefault(); uploadFiles(e.dataTransfer.files); } });
  drop.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });

  function saveOrder() {
    var ids = Array.prototype.map.call(list.querySelectorAll('.photo'), function (li) { return Number(li.dataset.id); });
    api('/admin/villas/' + villa + '/photos/order', { ids: ids }).then(function (j) { renderPhotos(j.photos); toast('Порядок сохранён'); }).catch(function (e) { toast(e.message); });
  }

  list.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cover) api('/admin/photos/' + b.dataset.cover + '/cover').then(function (j) { renderPhotos(j.photos); toast('Обложка выбрана'); }).catch(function (er) { toast(er.message); });
    if (b.dataset.del && window.confirm('Удалить это фото? Его нельзя будет восстановить.')) api('/admin/photos/' + b.dataset.del + '/delete').then(function (j) { renderPhotos(j.photos); toast('Фото удалено'); }).catch(function (er) { toast(er.message); });
    if (b.dataset.move) {
      var li = b.closest('.photo');
      if (b.dataset.move === '-1' && li.previousElementSibling) list.insertBefore(li, li.previousElementSibling);
      else if (b.dataset.move === '1' && li.nextElementSibling) list.insertBefore(li.nextElementSibling, li);
      else return;
      saveOrder();
    }
  });
  list.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset.alt) return;
    api('/admin/photos/' + el.dataset.id + '/alt', { lang: el.dataset.alt, value: el.value }).then(function () { el.classList.add('saved'); setTimeout(function () { el.classList.remove('saved'); }, 1200); }).catch(function (er) { toast(er.message); });
  });

  var dragged = null;
  list.addEventListener('dragstart', function (e) { var li = e.target.closest('.photo'); if (!li || e.target.closest('input')) return; dragged = li; li.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', li.dataset.id); });
  list.addEventListener('dragover', function (e) {
    if (!dragged) return; e.preventDefault();
    var over = e.target.closest('.photo'); if (!over || over === dragged) return;
    var r = over.getBoundingClientRect();
    list.insertBefore(dragged, (e.clientX - r.left) > r.width / 2 ? over.nextSibling : over);
  });
  list.addEventListener('dragend', function () { if (!dragged) return; dragged.classList.remove('dragging'); dragged = null; saveOrder(); });

})();
