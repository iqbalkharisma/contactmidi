(() => {
  const STORAGE_KEY = 'retail_contacts_v1';
  const ROLES = ['Semua', 'AM', 'AC', 'COS', 'ACOS', 'IT', 'Office'];

  const DEFAULT_CONTACTS = [
    {
      id: 'c1',
      name: 'Budi Santoso',
      role: 'AM',
      area: 'Jabodetabek 2',
      storeCode: '-',
      storeName: 'Regional Office',
      storeIp: '-',
      phone: '0812-3456-7890',
      mapsUrl: '',
      notes: 'PIC Area Jabodetabek 2',
      pinned: true
    },
    {
      id: 'c2',
      name: 'Rina Wijaya',
      role: 'AC',
      area: 'Bekasi Timur',
      storeCode: '-',
      storeName: 'Area Coordinator',
      storeIp: '-',
      phone: '0813-9876-5432',
      mapsUrl: '',
      notes: '',
      pinned: false
    },
    {
      id: 'c3',
      name: 'Andi Pratama',
      role: 'COS',
      area: 'Bekasi Timur',
      storeCode: 'T012',
      storeName: 'Toko Grand Galaxy',
      storeIp: '10.12.45.101',
      phone: '0857-1122-3344',
      mapsUrl: 'https://maps.google.com/?q=-6.2636,106.9718',
      notes: 'Shift Pagi',
      pinned: false
    },
    {
      id: 'c4',
      name: 'Siti Nurhaliza',
      role: 'ACOS',
      area: 'Bekasi Timur',
      storeCode: 'T012',
      storeName: 'Toko Grand Galaxy',
      storeIp: '10.12.45.101',
      phone: '0821-4455-6677',
      mapsUrl: 'https://maps.google.com/?q=-6.2636,106.9718',
      notes: '',
      pinned: false
    },
    {
      id: 'c5',
      name: 'Dimas Saputra',
      role: 'IT',
      area: 'Head Office',
      storeCode: 'IT-01',
      storeName: 'IT Support / Helpdesk',
      storeIp: '10.10.1.50',
      phone: '0878-9988-7766',
      mapsUrl: '',
      notes: 'Support Jaringan & POS',
      pinned: true
    },
    {
      id: 'c6',
      name: 'Maya Putri',
      role: 'Office',
      area: 'Head Office',
      storeCode: 'HO-01',
      storeName: 'HRD & Operasional',
      storeIp: '-',
      phone: '0819-2233-4455',
      mapsUrl: '',
      notes: 'Jam kerja 08:00 - 17:00',
      pinned: false
    }
  ];

  let contacts = loadContacts();
  let activeRole = 'Semua';
  let searchQuery = '';

  // DOM Elements
  const contactGrid = document.getElementById('contactGrid');
  const emptyState = document.getElementById('emptyState');
  const roleFilters = document.getElementById('roleFilters');
  const searchInput = document.getElementById('searchInput');
  const toastEl = document.getElementById('toast');

  const contactModal = document.getElementById('contactModal');
  const contactForm = document.getElementById('contactForm');
  const modalTitle = document.getElementById('modalTitle');
  const btnDeleteContact = document.getElementById('btnDeleteContact');

  const dataModal = document.getElementById('dataModal');

  // Helpers
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    const trimmed = String(url ?? '').trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      return '';
    }
    return '';
  }

  function formatWaNumber(phone) {
    let digits = String(phone ?? '').replace(/\D/g, '');
    if (digits.startsWith('0')) {
      digits = '62' + digits.slice(1);
    } else if (digits.startsWith('8')) {
      digits = '62' + digits;
    }
    return digits;
  }

  function formatPhoneDisplay(phone) {
    const digits = formatWaNumber(phone);
    if (!digits) return String(phone ?? '');
    const local = digits.startsWith('62') ? digits.slice(2) : digits;
    const p1 = local.slice(0, 3);
    const p2 = local.slice(3, 7);
    const p3 = local.slice(7);
    return '+62 ' + [p1, p2, p3].filter(Boolean).join('-');
  }

  function loadContacts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [...DEFAULT_CONTACTS];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...DEFAULT_CONTACTS];
    } catch {
      return [...DEFAULT_CONTACTS];
    }
  }

  function saveContacts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    } catch {
      showToast('Gagal menyimpan ke browser (penyimpanan penuh).');
    }
  }

  let toastTimer;
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2600);
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} disalin: ${text}`);
    } catch {
      showToast('Browser memblokir salin otomatis.');
    }
  }

  // Render
  function renderFilters() {
    roleFilters.innerHTML = '';
    ROLES.forEach((role) => {
      const count = role === 'Semua'
        ? contacts.length
        : contacts.filter((c) => c.role === role).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip ${activeRole === role ? 'active' : ''}`;
      btn.innerHTML = `<span>${escapeHtml(role)}</span><span class="chip-count">${count}</span>`;
      btn.addEventListener('click', () => {
        activeRole = role;
        renderFilters();
        renderContacts();
      });
      roleFilters.appendChild(btn);
    });
  }

  function renderContacts() {
    const q = searchQuery.trim().toLowerCase();
    const filtered = contacts
      .filter((c) => activeRole === 'Semua' || c.role === activeRole)
      .filter((c) => {
        if (!q) return true;
        const haystack = [
          c.name, c.role, c.area, c.storeCode, c.storeName, c.storeIp, c.phone, c.notes
        ].join(' ').toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

    contactGrid.innerHTML = '';
    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
      return;
    }
    emptyState.classList.add('hidden');

    filtered.forEach((c) => {
      const card = document.createElement('article');
      card.className = `card ${c.pinned ? 'pinned' : ''}`;

      const waDigits = formatWaNumber(c.phone);
      const waHref = waDigits ? `https://wa.me/${waDigits}` : '#';
      const displayPhone = formatPhoneDisplay(c.phone);
      const safeMaps = sanitizeUrl(c.mapsUrl);
      const roleClass = `badge-${String(c.role || 'office').toLowerCase()}`;
      const storeLabel = [c.storeCode, c.storeName].filter((v) => v && v !== '-').join(' / ') || '-';

      card.innerHTML = `
        <div class="card-top">
          <div class="card-title-wrap">
            <button class="pin-btn ${c.pinned ? 'active' : ''}" type="button" title="Pin / Favorit" aria-label="Pin kontak">★</button>
            <div class="name">${escapeHtml(c.name)}</div>
          </div>
          <span class="badge ${escapeHtml(roleClass)}">${escapeHtml(c.role)}</span>
        </div>
        <div class="card-meta">
          <div>Area: <strong>${escapeHtml(c.area || '-')}</strong></div>
          <div>Toko: <strong>${escapeHtml(storeLabel)}</strong></div>
          ${c.storeIp && c.storeIp !== '-' ? `<div class="meta-ip" title="Klik untuk salin IP">IP: ${escapeHtml(c.storeIp)}</div>` : ''}
          ${c.notes ? `<div class="notes">${escapeHtml(c.notes)}</div>` : ''}
        </div>
        <div class="phone" title="Klik untuk salin nomor WA">${escapeHtml(displayPhone)}</div>
        <div class="card-actions">
          <a class="btn btn-wa btn-sm" href="${waHref}" target="_blank" rel="noopener noreferrer">Chat WA</a>
          ${safeMaps
            ? `<a class="btn btn-maps btn-sm" href="${escapeHtml(safeMaps)}" target="_blank" rel="noopener noreferrer">Maps</a>`
            : `<button class="btn btn-maps btn-sm btn-maps-disabled" type="button" disabled title="Link Google Maps belum diisi">Maps</button>`}
          <button class="btn btn-outline btn-sm btn-edit" type="button">Edit</button>
        </div>
      `;

      card.querySelector('.pin-btn').addEventListener('click', () => {
        c.pinned = !c.pinned;
        saveContacts();
        renderContacts();
      });

      const ipEl = card.querySelector('.meta-ip');
      if (ipEl) {
        ipEl.addEventListener('click', () => copyText(c.storeIp, 'IP Toko'));
      }

      card.querySelector('.phone').addEventListener('click', () => {
        const localDigits = waDigits.startsWith('62') ? '0' + waDigits.slice(2) : waDigits;
        copyText(localDigits, 'Nomor WA');
      });

      card.querySelector('.btn-edit').addEventListener('click', () => openContactModal(c));

      contactGrid.appendChild(card);
    });

    if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.gsap.fromTo(
        contactGrid.children,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.28, stagger: 0.04, ease: 'power2.out', clearProps: 'transform' }
      );
    }
  }

  function toTitleCase(str) {
    return str.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  }

  function isGoogleMapsUrl(url) {
    const safe = sanitizeUrl(url);
    if (!safe) return false;
    try {
      const host = new URL(safe).hostname.toLowerCase();
      return (
        host === 'maps.app.goo.gl' ||
        host === 'goo.gl' ||
        host.includes('google.') && safe.toLowerCase().includes('maps')
      );
    } catch {
      return false;
    }
  }

  const fieldName = document.getElementById('fieldName');
  const fieldArea = document.getElementById('fieldArea');
  const fieldStoreCode = document.getElementById('fieldStoreCode');
  const fieldStoreName = document.getElementById('fieldStoreName');
  const fieldStoreIp = document.getElementById('fieldStoreIp');
  const fieldPhone = document.getElementById('fieldPhone');

  fieldName.addEventListener('input', (e) => {
    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, '');
    e.target.value = toTitleCase(cleaned);
  });

  fieldArea.addEventListener('input', (e) => {
    const cleaned = e.target.value.replace(/[^a-zA-Z\s]/g, '');
    e.target.value = toTitleCase(cleaned);
  });

  fieldStoreCode.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  });

  fieldStoreName.addEventListener('input', (e) => {
    const cleaned = e.target.value.replace(/[^a-zA-Z0-9\s]/g, '');
    e.target.value = toTitleCase(cleaned);
  });

  fieldStoreIp.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9.]/g, '');
  });

  fieldPhone.addEventListener('input', (e) => {
    const raw = e.target.value;
    if (!raw.trim()) return;
    e.target.value = formatPhoneDisplay(raw);
  });

  // Modal Tambah / Edit
  function openContactModal(contact = null) {
    contactForm.reset();
    if (contact) {
      modalTitle.textContent = 'Edit Kontak';
      document.getElementById('contactId').value = contact.id;
      document.getElementById('fieldName').value = contact.name || '';
      document.getElementById('fieldRole').value = contact.role || 'AM';
      document.getElementById('fieldArea').value = contact.area || '';
      document.getElementById('fieldStoreCode').value = contact.storeCode || '';
      document.getElementById('fieldStoreName').value = contact.storeName || '';
      document.getElementById('fieldStoreIp').value = contact.storeIp || '';
      fieldPhone.value = formatPhoneDisplay(contact.phone || '');
      document.getElementById('fieldMaps').value = contact.mapsUrl || '';
      document.getElementById('fieldNotes').value = contact.notes || '';
      btnDeleteContact.classList.remove('hidden');
    } else {
      modalTitle.textContent = 'Tambah Kontak';
      document.getElementById('contactId').value = '';
      btnDeleteContact.classList.add('hidden');
    }
    contactModal.classList.remove('hidden');
  }

  function closeContactModal() {
    contactModal.classList.add('hidden');
  }

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('contactId').value;
    const payload = {
      id: id || 'c_' + Date.now(),
      name: document.getElementById('fieldName').value.trim(),
      role: document.getElementById('fieldRole').value,
      area: document.getElementById('fieldArea').value.trim(),
      storeCode: document.getElementById('fieldStoreCode').value.trim(),
      storeName: document.getElementById('fieldStoreName').value.trim(),
      storeIp: document.getElementById('fieldStoreIp').value.trim(),
      phone: document.getElementById('fieldPhone').value.trim(),
      mapsUrl: document.getElementById('fieldMaps').value.trim(),
      notes: document.getElementById('fieldNotes').value.trim(),
      pinned: false
    };

    if (!payload.name || !payload.phone) {
      showToast('Nama dan Nomor WhatsApp wajib diisi.');
      return;
    }

    if (payload.mapsUrl && !isGoogleMapsUrl(payload.mapsUrl)) {
      showToast('Link Maps harus berupa tautan Google Maps yang valid.');
      return;
    }

    if (id) {
      const idx = contacts.findIndex((c) => c.id === id);
      if (idx !== -1) {
        payload.pinned = Boolean(contacts[idx].pinned);
        contacts[idx] = payload;
      }
      showToast('Kontak diperbarui.');
    } else {
      contacts.unshift(payload);
      showToast('Kontak ditambahkan.');
    }

    saveContacts();
    renderFilters();
    renderContacts();
    closeContactModal();
  });

  btnDeleteContact.addEventListener('click', () => {
    const id = document.getElementById('contactId').value;
    if (!id) return;
    if (!confirm('Yakin ingin menghapus kontak ini?')) return;
    contacts = contacts.filter((c) => c.id !== id);
    saveContacts();
    renderFilters();
    renderContacts();
    closeContactModal();
    showToast('Kontak dihapus.');
  });

  // Export / Import
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  document.getElementById('btnExportJson').addEventListener('click', () => {
    downloadFile('kontak-kerja-retail.json', JSON.stringify(contacts, null, 2), 'application/json');
    showToast('Backup JSON berhasil diunduh.');
  });

  document.getElementById('btnExportCsv').addEventListener('click', () => {
    const headers = ['Nama', 'Jabatan', 'Area', 'Kode Toko', 'Nama Toko', 'IP Toko', 'Nomor WA', 'Link Maps', 'Catatan'];
    const rows = contacts.map((c) => [
      c.name, c.role, c.area, c.storeCode, c.storeName, c.storeIp, c.phone, c.mapsUrl, c.notes
    ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    downloadFile('kontak-kerja-retail.csv', [headers.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8;');
    showToast('File CSV berhasil diunduh.');
  });

  function parseCsvLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  document.getElementById('importFileInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result);
        let imported = [];
        if (file.name.toLowerCase().endsWith('.csv')) {
          const lines = text.split(/\r?\n/).filter((l) => l.trim());
          if (lines.length < 2) throw new Error('CSV kosong');
          imported = lines.slice(1).map((line, idx) => {
            const cols = parseCsvLine(line);
            return {
              id: 'csv_' + Date.now() + '_' + idx,
              name: cols[0] || '',
              role: cols[1] || 'Office',
              area: cols[2] || '',
              storeCode: cols[3] || '',
              storeName: cols[4] || '',
              storeIp: cols[5] || '',
              phone: cols[6] || '',
              mapsUrl: cols[7] || '',
              notes: cols[8] || '',
              pinned: false
            };
          }).filter((c) => c.name && c.phone);
        } else {
          const parsed = JSON.parse(text);
          if (!Array.isArray(parsed)) throw new Error('Format tidak valid');
          imported = parsed;
        }
        contacts = imported;
        saveContacts();
        renderFilters();
        renderAreaFilter();
        renderContacts();
        dataModal.classList.add('hidden');
        showToast(`Berhasil mengimpor ${contacts.length} kontak.`);
      } catch {
        showToast('Gagal import: pastikan file JSON atau CSV valid.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btnClearAll').addEventListener('click', () => {
    if (!confirm('Yakin ingin mengosongkan semua data kontak? Tindakan ini tidak bisa dibatalkan.')) return;
    contacts = [];
    saveContacts();
    renderFilters();
    renderContacts();
    dataModal.classList.add('hidden');
    showToast('Semua data kontak telah dikosongkan.');
  });

  // Event Listeners
  document.getElementById('btnAddContact').addEventListener('click', () => openContactModal());
  document.getElementById('closeContactModal').addEventListener('click', closeContactModal);
  document.getElementById('btnCancelContact').addEventListener('click', closeContactModal);

  document.getElementById('btnExportImport').addEventListener('click', () => dataModal.classList.remove('hidden'));
  document.getElementById('closeDataModal').addEventListener('click', () => dataModal.classList.add('hidden'));

  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderContacts();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeContactModal();
      dataModal.classList.add('hidden');
    }
  });

  if (window.Lenis && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const lenis = new window.Lenis({ duration: 1.0, smoothWheel: true });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  // Init
  renderFilters();
  renderContacts();
})();
