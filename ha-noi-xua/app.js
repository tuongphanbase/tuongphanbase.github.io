/* global L, HNX */
(async function () {
  const { esc, roundM } = HNX;
  const [banDo, ghiChu] = await Promise.all([
    fetch('data/ban-do.json').then((r) => r.json()),
    fetch('data/ghi-chu.json').then((r) => r.json()),
  ]);
  const maps = banDo.maps;
  const ids = maps.map((m) => m.id);
  const st = HNX.parseState(location.hash, ids);

  const map = L.map('map', { zoomControl: true, minZoom: 12, maxZoom: 19 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);

  // Lớp bản đồ cũ: ô cắt sẵn trong thư mục o/, nét nhất ở mức 16, phóng to hơn thì giãn ảnh.
  const layers = {};
  for (const m of maps) {
    layers[m.id] = L.tileLayer(`o/${m.id}/{z}/{x}/{y}.webp`, {
      minZoom: 12, maxZoom: 19, minNativeZoom: 12, maxNativeZoom: 16,
      bounds: L.latLngBounds(m.bounds), errorTileUrl: '', className: 'old-map',
      attribution: `Bản đồ ${m.nam}: BnF, phạm vi công cộng`,
    });
  }
  let current = null;

  const sw = maps.find((m) => m.id === st.ban) || maps[maps.length - 1];
  if (st.ll) map.setView(st.ll, st.z || 15);
  else map.fitBounds(L.latLngBounds([[21.015, 105.832], [21.042, 105.858]]));

  // ---------- chọn bản đồ, độ đậm, màn trượt ----------
  const mapsEl = document.getElementById('maps');
  mapsEl.innerHTML = maps.map((m) => `<label><input type="radio" name="ban" value="${esc(m.id)}"${m.id === sw.id ? ' checked' : ''}> Năm ${esc(m.nam)}</label>`).join('');
  const slider = document.getElementById('slider');
  const sliderLabel = document.getElementById('slider-label');
  slider.value = st.mo;
  document.querySelector(`input[name="kieu"][value="${st.kieu}"]`).checked = true;

  const divider = L.DomUtil.create('div', 'divider', map.getContainer());
  divider.setAttribute('aria-hidden', 'true');

  function applyView() {
    if (!current) return;
    const c = current.getContainer();
    if (!c) return;
    const v = Number(slider.value);
    if (st.kieu === 'truot') {
      current.setOpacity(1);
      const size = map.getSize();
      const nw = map.containerPointToLayerPoint([0, 0]);
      const se = map.containerPointToLayerPoint(size);
      c.style.clip = HNX.clipRect(nw, se, v / 100);
      divider.style.display = 'block';
      divider.style.left = `${Math.round(size.x * v / 100)}px`;
      sliderLabel.textContent = 'Vạch chia: bên trái là bản đồ cũ';
    } else {
      c.style.clip = '';
      current.setOpacity(v / 100);
      divider.style.display = 'none';
      sliderLabel.textContent = 'Độ đậm bản đồ cũ';
    }
  }

  function showMap(id) {
    if (current) map.removeLayer(current);
    current = layers[id];
    st.ban = id;
    current.addTo(map);
    current.once('load', applyView);
    applyView();
    renderNotes();
    saveState();
  }

  let saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const c = map.getCenter();
      st.mo = Number(slider.value); st.ll = [c.lat, c.lng]; st.z = map.getZoom();
      history.replaceState(null, '', HNX.stateHash(st));
    }, 300);
  }

  mapsEl.addEventListener('change', (e) => showMap(e.target.value));
  document.querySelectorAll('input[name="kieu"]').forEach((r) => r.addEventListener('change', (e) => {
    st.kieu = e.target.value;
    if (st.kieu === 'truot' && Number(slider.value) < 10) slider.value = 50;
    applyView(); saveState();
  }));
  slider.addEventListener('input', () => { applyView(); saveState(); });
  map.on('move zoom viewreset resize', applyView);
  map.on('moveend', saveState);

  // ---------- ghi chú và phố đổi tên ----------
  const nhan = ghiChu.nhan || {};
  const badge = (k) => `<span class="badge ${k === 'ban-do' ? 'map' : 'auto'}">${esc(nhan[k] || 'Chưa kiểm')}</span>`;
  const noteLayer = L.layerGroup().addTo(map);
  const noteIcon = (cls) => L.divIcon({ className: `pin ${cls}`, iconSize: [16, 16] });

  function renderNotes() {
    noteLayer.clearLayers();
    if (!document.getElementById('show-notes').checked) return;
    for (const n of ghiChu.ghi_chu) {
      L.marker([n.lat, n.lon], { icon: noteIcon(n.loai), title: n.ten, keyboard: true })
        .bindPopup(`<b>${esc(n.ten)}</b><p>${esc(n.noi_dung)}</p>${badge(n.nhan)}`).addTo(noteLayer);
    }
    for (const r of ghiChu.doi_ten) {
      L.marker([r.lat, r.lon], { icon: noteIcon('pho'), title: `${r.cu}, nay là ${r.nay}`, keyboard: true })
        .bindPopup(renameHtml(r)).addTo(noteLayer);
    }
  }

  function renameHtml(r) {
    return `<b>${esc(r.cu)}</b><p>Nay là phố ${esc(r.nay)}.</p>${badge(r.nhan)}
      <p><a href="${esc(HNX.tenDuongUrl(r.w, r.lat, r.lon))}" target="_blank" rel="noopener">Xem phố ${esc(r.nay)} trên Tên đường</a></p>`;
  }

  const notesEl = document.getElementById('notes');
  notesEl.innerHTML = ghiChu.ghi_chu.map((n, i) => `<li><button class="link" data-i="${i}">${esc(n.ten)}</button> <span class="small">xem bản ${esc(n.xem)}</span></li>`).join('');
  notesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const n = ghiChu.ghi_chu[Number(b.dataset.i)];
    if (n.xem && n.xem !== st.ban) { document.querySelector(`input[name="ban"][value="${n.xem}"]`).checked = true; showMap(n.xem); }
    map.setView([n.lat, n.lon], 16);
    L.popup().setLatLng([n.lat, n.lon]).setContent(`<b>${esc(n.ten)}</b><p>${esc(n.noi_dung)}</p>${badge(n.nhan)}`).openOn(map);
    document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  const renEl = document.getElementById('renames');
  renEl.innerHTML = ghiChu.doi_ten.map((r, i) => `<li><button class="link" data-i="${i}">${esc(r.cu)}</button> → ${esc(r.nay)}</li>`).join('');
  renEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const r = ghiChu.doi_ten[Number(b.dataset.i)];
    if (st.ban !== '1929') { document.querySelector('input[name="ban"][value="1929"]').checked = true; showMap('1929'); }
    map.setView([r.lat, r.lon], 17);
    L.popup().setLatLng([r.lat, r.lon]).setContent(renameHtml(r)).openOn(map);
    document.getElementById('map').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  document.getElementById('show-notes').addEventListener('change', renderNotes);

  // ---------- điểm mốc dùng để nắn ----------
  const gcpLayer = L.layerGroup();
  function renderGcps() {
    gcpLayer.clearLayers();
    const m = maps.find((x) => x.id === st.ban);
    for (const g of m.gcps) {
      const named = g.loai !== 'luoi-pho';
      L.circleMarker([g.lat, g.lon], { radius: named ? 6 : 3, color: named ? '#b3261e' : '#555', weight: 1.5, fillOpacity: 0.6 })
        .bindPopup(`<b>${esc(named ? g.ten : 'Điểm khớp lưới phố')}</b><p>Lệch sau khi nắn: ${esc(roundM(g.sai_so_m))}.</p>`)
        .addTo(gcpLayer);
    }
  }
  document.getElementById('show-gcps').addEventListener('change', (e) => {
    if (e.target.checked) { renderGcps(); gcpLayer.addTo(map); } else map.removeLayer(gcpLayer);
  });
  mapsEl.addEventListener('change', () => { if (map.hasLayer(gcpLayer)) renderGcps(); });

  // ---------- nguồn và sai số ----------
  document.getElementById('sources').innerHTML = maps.map((m) => `<p><b>Năm ${esc(m.nam)}:</b> ${esc(m.ten)}. ${esc(m.tac_gia)}. Bản gốc: ${esc(m.goc)}.
    Bản quét: <a href="${esc(m.nguon)}" target="_blank" rel="noopener">Wikimedia Commons</a>. ${esc(m.giay_phep)}.</p>`).join('');
  document.getElementById('errors').textContent = maps.map((m) => {
    const s = HNX.errorSummary(m.gcps);
    const moc = m.gcps.filter((g) => g.loai === 'moc').map((g) => `${g.ten} ${roundM(g.sai_so_m)}`).join(', ');
    return `Bản ${m.nam}: ${s.n} điểm, lệch trung vị ${roundM(s.median)}, lớn nhất ${roundM(s.max)} (điểm mốc: ${moc}).`;
  }).join(' ');

  // ---------- bấm bản đồ: con đường hôm nay ở chỗ đó ----------
  let streets = null;
  async function loadStreets() {
    if (!streets) {
      streets = fetch('https://tuongphanbase.github.io/ten-duong/data/streets-hn.json')
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then((d) => d.streets);
    }
    return streets;
  }
  map.on('click', async (e) => {
    const { lat, lng } = e.latlng;
    const pop = L.popup().setLatLng(e.latlng).setContent('<p class="small">Đang tìm con đường gần nhất…</p>').openOn(map);
    try {
      const list = await loadStreets();
      const hit = HNX.nearestStreet(list, lat, lng, 60);
      if (!hit) { pop.setContent('<p>Gần đây không có con đường có tên nào trong dữ liệu của trang Tên đường.</p>'); return; }
      pop.setContent(`<b>${esc(hit.street.n)}</b><p class="small">Đường hôm nay, cách chỗ bấm ${esc(roundM(hit.d))}.</p>
        <p><a href="${esc(HNX.tenDuongUrl(hit.street.w, hit.lat, hit.lon))}" target="_blank" rel="noopener">Tên đường này mang tên ai?</a></p>`);
    } catch (err) {
      streets = null;
      pop.setContent('<p>Chưa tải được dữ liệu đường phố. Thử bấm lại sau.</p>');
    }
  });

  showMap(sw.id);
})();
