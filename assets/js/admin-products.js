/**
 * OwwCommerce Admin Products App (Vanilla JS)
 */
document.addEventListener('DOMContentLoaded', function () {
    const appContainer = document.getElementById('owwc-products-app');
    const addForm = document.getElementById('owwc-add-product-form');

    // Load URL REST API WP
    const apiBase = `${owwcSettings.restUrl}owwc/v1/products`;
    const nonce = owwcSettings.nonce;

    // Helper untuk mencegah XSS
    const escapeHTML = window.owwcEscapeHTML;

    // =========================================================
    // LIST VIEW MODE (Jika ada container tabel)
    // =========================================================
    if (appContainer) {
        let currentPage = 1;
        const perPage = 10;

        async function fetchProducts(page = 1) {
            currentPage = page;
            appContainer.innerHTML = '<div class="owwc-admin-card" style="padding:0;"><p style="padding: 24px; text-align: center; color: #666;">Memuat produk...</p></div>';
            try {
                const res = await fetch(window.owwcBuildRestUrl('owwc/v1/products', { page, per_page: perPage }), {
                    method: 'GET',
                    headers: {
                        'X-WP-Nonce': nonce,
                        'Content-Type': 'application/json'
                    }
                });

                if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

                const data = await res.json();
                renderTable(data);
            } catch (e) {
                console.error("Fetch error:", e);
                appContainer.innerHTML = '<div class="notice notice-error"><p>Gagal memuat produk. Silakan cek konsol.</p></div>';
            }
        }

        function renderTable(data) {
            const products = data.items || [];
            if (!products.length) {
                appContainer.innerHTML = '<div class="owwc-admin-card" style="padding:24px; text-align:center;"><p>Produk tidak ditemukan. Ayo buat satu!</p></div>';
                return;
            }

            let html = `
                <div class="owwc-admin-card" style="padding:0; overflow:hidden;">
                <div class="owwc-table-responsive">
                <table class="owwc-admin-table" style="margin:0; border:none;">
                    <thead>
                        <tr>
                            <th style="width: 10%;">Gambar</th>
                            <th style="width: 40%;">Nama Produk</th>
                            <th style="width: 18%;">Harga (Rp)</th>
                            <th style="width: 15%;">Stok</th>
                            <th style="width: 17%; text-align: right;">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            products.forEach(p => {
                const imgHtml = p.image_url
                    ? `<img src="${escapeHTML(p.image_url)}" alt="${escapeHTML(p.title)}" style="width:40px;height:40px;object-fit:cover;border-radius:4px;">`
                    : `<span style="display:inline-block;width:40px;height:40px;background:#f0f0f1;border-radius:4px;border:1px solid #dcdcdc;"></span>`;

                html += `
                    <tr>
                        <td style="vertical-align: middle;">${imgHtml}</td>
                        <td style="vertical-align: middle;"><strong>${escapeHTML(p.title)}</strong></td>
                        <td style="vertical-align: middle;">${Number(p.price).toLocaleString()}</td>
                        <td style="vertical-align: middle;">
                            <span class="owwc-badge ${p.stock_qty > 0 ? 'completed' : 'failed'}">
                                ${p.stock_qty > 0 ? p.stock_qty + ' Tersedia' : 'Habis'}
                            </span>
                        </td>
                        <td style="text-align: right; vertical-align: middle;">
                            <a href="${escapeHTML(owwcSettings.homeUrl)}${escapeHTML(owwcSettings.productBase)}/${escapeHTML(p.slug)}" target="_blank" class="owwc-admin-btn owwc-admin-btn-sm" style="text-decoration:none; background:#2271b1; color:white; margin-right:4px;">Lihat</a>
                            <a href="?page=owwc-products&action=edit&id=${p.id}" class="owwc-admin-btn owwc-btn-secondary owwc-admin-btn-sm" style="text-decoration:none; margin-right:4px;">Edit</a>
                            <button class="owwc-admin-btn owwc-admin-btn-danger owwc-btn-delete owwc-admin-btn-sm" data-id="${p.id}">Hapus</button>
                        </td>
                    </tr>
                `;
            });

            html += '</tbody></table></div></div>';

            // Pagination UI
            if (data.total_pages > 1) {
                html += `
                    <div class="owwc-admin-pagination owwc-flex-between owwc-p-3 owwc-mt-3" style="background:white; border-radius:var(--owwc-admin-radius); border:1px solid #e5e7eb;">
                        <div class="pagination-info owwc-text-muted">
                            Menampilkan halaman <strong>${data.current_page}</strong> dari <strong>${data.total_pages}</strong> (Total: ${data.total_items} produk)
                        </div>
                        <div class="pagination-controls owwc-flex owwc-flex-gap-2">
                            <button class="owwc-admin-btn owwc-btn-secondary owwc-admin-btn-sm owwc-prev-page" ${data.current_page <= 1 ? 'disabled' : ''}>&laquo; Sebelumnya</button>
                            <button class="owwc-admin-btn owwc-btn-secondary owwc-admin-btn-sm owwc-next-page" ${data.current_page >= data.total_pages ? 'disabled' : ''}>Selanjutnya &raquo;</button>
                        </div>
                    </div>
                `;
            }

            appContainer.innerHTML = html;

            // Pagination Events
            const prevBtn = appContainer.querySelector('.owwc-prev-page');
            const nextBtn = appContainer.querySelector('.owwc-next-page');

            if (prevBtn) {
                prevBtn.addEventListener('click', () => fetchProducts(currentPage - 1));
            }
            if (nextBtn) {
                nextBtn.addEventListener('click', () => fetchProducts(currentPage + 1));
            }

            document.querySelectorAll('.owwc-btn-delete').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.target.getAttribute('data-id');
                    owwcConfirm('Apakah Anda yakin ingin menghapus produk ini?', async () => {
                        await deleteProduct(id);
                    });
                });
            });
        }

        async function deleteProduct(id) {
            try {
                const res = await fetch(`${apiBase}/${id}`, {
                    method: 'DELETE',
                    headers: {
                        'X-WP-Nonce': nonce,
                        'Content-Type': 'application/json'
                    }
                });
                if (res.ok) {
                    fetchProducts();
                } else {
                    owwcAlert('Gagal menghapus produk.');
                }
            } catch (e) {
                owwcAlert('Gagal menghapus produk.');
            }
        }

        fetchProducts();

        // Bulk Stock Update Logic
        const bulkStockBtn = document.getElementById('owwc-bulk-stock-btn');
        const bulkSetWrap = document.getElementById('owwc-bulk-set-all-wrap');
        const setAllBtn = document.getElementById('owwc-bulk-stock-all-btn');
        const setAllInput = document.getElementById('owwc-bulk-stock-all-input');
        let isBulkMode = false;

        if (bulkStockBtn) {
            bulkStockBtn.addEventListener('click', async () => {
                if (!isBulkMode) {
                    // Masuk ke mode edit
                    isBulkMode = true;
                    bulkStockBtn.textContent = 'Simpan Stok';
                    bulkStockBtn.classList.remove('owwc-btn-secondary');
                    bulkStockBtn.classList.add('owwc-admin-btn'); // Primary color

                    // Tampilkan helper "Set Semua"
                    if (bulkSetWrap) bulkSetWrap.style.display = 'flex';

                    document.querySelectorAll('.owwc-badge').forEach(badge => {
                        const td = badge.closest('td');
                        const tr = td.closest('tr');
                        const deleteBtn = tr.querySelector('.owwc-btn-delete');
                        const editLink = tr.querySelector('a[href*="id="]');

                        const prodId = deleteBtn ? deleteBtn.getAttribute('data-id') :
                            (editLink ? editLink.href.split('id=')[1].split('&')[0] : null);

                        console.log("Bulk Edit Mode - Found Prod ID:", prodId);

                        if (!prodId) return;

                        const currentStock = badge.textContent.trim().split(' ')[0];
                        td.innerHTML = `<input type="number" class="owwc-admin-input bulk-stock-input" data-id="${prodId}" value="${currentStock === 'Out' ? 0 : currentStock}" min="0">`;
                    });
                } else {
                    // Simpan data
                    const inputs = document.querySelectorAll('.bulk-stock-input');
                    const updateData = [];

                    inputs.forEach(input => {
                        const id = input.getAttribute('data-id');
                        if (id) {
                            updateData.push({
                                id: parseInt(id),
                                stock: parseInt(input.value)
                            });
                        }
                    });

                    if (updateData.length === 0) {
                        owwcAlert('Tidak ada data produk yang ditemukan untuk diperbarui.');
                        bulkStockBtn.disabled = false;
                        bulkStockBtn.textContent = 'Simpan Stok';
                        return;
                    }

                    bulkStockBtn.disabled = true;
                    bulkStockBtn.textContent = 'Menyimpan...';

                    try {
                        const res = await fetch(`${apiBase}/bulk-update-stock`, {
                            method: 'POST',
                            headers: {
                                'X-WP-Nonce': nonce,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify(updateData)
                        });

                        if (res.ok) {
                            owwcAlert('Stok berhasil diperbarui secara massal!');
                            isBulkMode = false;
                            bulkStockBtn.textContent = 'Update Stok Massal';
                            bulkStockBtn.classList.add('owwc-btn-secondary');
                            bulkStockBtn.disabled = false;

                            // Sembunyikan helper "Set Semua"
                            if (bulkSetWrap) bulkSetWrap.style.display = 'none';

                            fetchProducts(currentPage);
                        } else {
                            owwcAlert('Gagal memperbarui stok.');
                            bulkStockBtn.disabled = false;
                            bulkStockBtn.textContent = 'Simpan Stok';
                        }
                    } catch (e) {
                        owwcAlert('Terjadi kesalahan jaringan.');
                        bulkStockBtn.disabled = false;
                        bulkStockBtn.textContent = 'Simpan Stok';
                    }
                }
            });
        }

        // Event Set Semua Stok
        if (setAllBtn && setAllInput) {
            setAllBtn.addEventListener('click', (e) => {
                e.preventDefault();
                const value = setAllInput.value;
                if (value === '') {
                    owwcAlert('Masukkan nilai stok terlebih dahulu.');
                    return;
                }

                const inputs = document.querySelectorAll('.bulk-stock-input');
                inputs.forEach(input => {
                    input.value = value;
                });
            });
        }
    }


    // =========================================================
    // ADD / EDIT FORM VIEW MODE (Jika ada Form Container)
    // =========================================================
    if (addForm) {
        const prodIdInput = document.getElementById('prod-id');
        const formTitle = document.getElementById('form-title');
        const submitBtn = document.getElementById('prod-submit-btn');
        const productId = prodIdInput ? prodIdInput.value : '';

        // --- VARIABLE PRODUCT LOGIC ---
        const prodType = document.getElementById('prod-type');
        const variableSection = document.getElementById('owwc-variable-product-section');
        const standardPriceFields = document.querySelectorAll('#prod-price, #prod-sale-price, #prod-sku, #prod-stock');
        const availableAttrSelect = document.getElementById('owwc-available-attributes');
        const addAttrBtn = document.getElementById('owwc-add-attribute-btn');
        const selectedAttrContainer = document.getElementById('owwc-selected-attributes');
        const generateVariationsBtn = document.getElementById('owwc-generate-variations-btn');
        const variationsList = document.getElementById('owwc-variations-list');

        let selectedAttributes = []; // Format: { id: 1, name: 'Size', terms: ['S', 'M'] }
        let currentVariations = []; // Format: { sku: '', price: 0, sale_price: 0, stock_qty: 0, attributes: { 1: 'S' } }
        let globalAttributesList = [];

        // Fetch Global Attributes
        async function fetchGlobalAttributes() {
            try {
                const res = await fetch(`${owwcSettings.restUrl}owwc/v1/attributes`, {
                    headers: { 'X-WP-Nonce': nonce }
                });
                const data = await res.json();
                globalAttributesList = Array.isArray(data) ? data : [];
                return globalAttributesList;
            } catch (e) {
                console.error("Error loading attributes", e);
                return [];
            }
        }

        // Handle Type Change UI
        function toggleProductTypeUI() {
            const isVariable = prodType.value === 'variable';
            if (variableSection) {
                variableSection.style.display = isVariable ? 'block' : 'none';
            }

            // Fields to disable/dim for variable product
            ['prod-price', 'prod-sale-price', 'prod-sku', 'prod-stock'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.disabled = isVariable;
                    const fieldWrap = el.closest('.form-field');
                    if (fieldWrap) {
                        fieldWrap.style.opacity = isVariable ? '0.5' : '1';
                    }
                }
            });
        }

        prodType?.addEventListener('change', toggleProductTypeUI);
        // Initial run
        toggleProductTypeUI();

        // Handle Tabs
        document.querySelectorAll('.owwc-tab-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.owwc-tab-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');

                document.querySelectorAll('.owwc-tab-content').forEach(c => {
                    c.classList.remove('active');
                    c.style.display = '';
                });
                const targetTab = document.getElementById(link.getAttribute('data-target'));
                if (targetTab) {
                    targetTab.classList.add('active');
                }
            });
        });

        function updateVariationTabBadge() {
            const varTabBtn = document.querySelector('.owwc-tab-link[data-target="owwc-tab-variations"]');
            if (varTabBtn) {
                varTabBtn.textContent = currentVariations.length > 0
                    ? `Variasi (${currentVariations.length})`
                    : 'Variasi';
            }
        }

        // Create New Global Attribute Inline
        const newAttrNameInput  = document.getElementById('owwc-new-attr-name');
        const newAttrTermsInput = document.getElementById('owwc-new-attr-terms');
        const createAttrBtn     = document.getElementById('owwc-create-attribute-btn');

        createAttrBtn?.addEventListener('click', async () => {
            const name = newAttrNameInput ? newAttrNameInput.value.trim() : '';
            if (!name) {
                owwcAlert('Masukkan nama atribut baru terlebih dahulu.');
                return;
            }
            const rawTerms = newAttrTermsInput ? newAttrTermsInput.value : '';
            const termNames = rawTerms.split(',').map(s => s.trim()).filter(Boolean);

            createAttrBtn.disabled = true;
            const origText = createAttrBtn.textContent;
            createAttrBtn.textContent = 'Membuat…';

            try {
                const res = await fetch(`${owwcSettings.restUrl}owwc/v1/attributes`, {
                    method: 'POST',
                    headers: { 'X-WP-Nonce': nonce, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name })
                });
                const createdAttr = await res.json();
                if (!res.ok || !createdAttr.id) {
                    throw new Error(createdAttr.message || 'Gagal membuat atribut.');
                }

                const createdTerms = [];
                for (const tName of termNames) {
                    const tRes = await fetch(`${owwcSettings.restUrl}owwc/v1/attributes/${createdAttr.id}/terms`, {
                        method: 'POST',
                        headers: { 'X-WP-Nonce': nonce, 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: tName })
                    });
                    if (tRes.ok) {
                        const tObj = await tRes.json();
                        createdTerms.push({ ...tObj, checked: true });
                    }
                }

                await fetchGlobalAttributes();
                selectedAttributes.push({
                    id: String(createdAttr.id),
                    name: createdAttr.name,
                    terms: createdTerms
                });
                if (newAttrNameInput) newAttrNameInput.value = '';
                if (newAttrTermsInput) newAttrTermsInput.value = '';
                renderSelectedAttributes();
            } catch (err) {
                owwcAlert(err.message || 'Gagal membuat atribut baru.');
            } finally {
                createAttrBtn.disabled = false;
                createAttrBtn.textContent = origText;
            }
        });

        function renderSelectedAttributes() {
            selectedAttrContainer.innerHTML = '';
            selectedAttributes.forEach((attr, idx) => {
                const div = document.createElement('div');
                div.className = 'owwc-admin-card';
                div.style.padding = '14px 16px';
                div.style.marginBottom = '12px';
                div.style.background = '#f8fafc';
                div.style.border = '1px solid #e2e8f0';
                div.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                        <strong style="font-size:13px; color:#0f172a;">${escapeHTML(attr.name)}</strong>
                        <button type="button" class="owwc-remove-attr" data-idx="${idx}" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:6px; padding:4px 10px; font-size:12px; font-weight:600; cursor:pointer;">Hapus</button>
                    </div>
                    <div style="margin-top:10px; display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
                        ${attr.terms.map(t => `<label style="display:inline-flex; align-items:center; gap:6px; padding:5px 12px; background:#fff; border:1px solid #cbd5e1; border-radius:9999px; font-size:12px; font-weight:500; color:#1e293b; cursor:pointer; margin:0;"><input type="checkbox" ${t.checked !== false ? 'checked' : ''} class="term-check" data-attr-id="${escapeHTML(attr.id)}" data-term-name="${escapeHTML(t.name)}" style="margin:0;"> <span>${escapeHTML(t.name)}</span></label>`).join('')}
                        <div style="display:inline-flex; gap:6px; align-items:center;">
                            <input type="text" class="owwc-admin-input owwc-new-term-input" data-attr-idx="${idx}" placeholder="Tambah nilai (mis. XL)…" style="width:170px; padding:5px 10px; font-size:12px; border-radius:9999px; margin:0;">
                            <button type="button" class="owwc-add-term-inline" data-attr-idx="${idx}" style="background:#fff; color:#0f172a; border:1px solid #cbd5e1; border-radius:9999px; padding:5px 12px; font-size:12px; font-weight:600; cursor:pointer; white-space:nowrap;">+ Nilai</button>
                        </div>
                    </div>
                `;
                selectedAttrContainer.appendChild(div);
            });

            document.querySelectorAll('.owwc-remove-attr').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    selectedAttributes.splice(parseInt(btn.getAttribute('data-idx'), 10), 1);
                    renderSelectedAttributes();
                });
            });

            document.querySelectorAll('.owwc-add-term-inline').forEach(btn => {
                btn.addEventListener('click', async () => {
                    const attrIdx = parseInt(btn.getAttribute('data-attr-idx'), 10);
                    const attr = selectedAttributes[attrIdx];
                    const input = selectedAttrContainer.querySelector(`.owwc-new-term-input[data-attr-idx="${attrIdx}"]`);
                    const termName = input ? input.value.trim() : '';
                    if (!attr || !termName) return;

                    btn.disabled = true;
                    try {
                        const res = await fetch(`${owwcSettings.restUrl}owwc/v1/attributes/${attr.id}/terms`, {
                            method: 'POST',
                            headers: { 'X-WP-Nonce': nonce, 'Content-Type': 'application/json' },
                            body: JSON.stringify({ name: termName })
                        });
                        const createdTerm = await res.json();
                        if (!res.ok || !createdTerm.name) {
                            throw new Error(createdTerm.message || 'Gagal menambah nilai.');
                        }
                        attr.terms.push({ ...createdTerm, checked: true });
                        renderSelectedAttributes();
                    } catch (err) {
                        owwcAlert(err.message || 'Gagal menambah nilai baru.');
                        btn.disabled = false;
                    }
                });
            });
        }

        // Generate Variations Logic
        generateVariationsBtn?.addEventListener('click', () => {
            const groups = [];
            selectedAttributes.forEach(attr => {
                const selectedTerms = [];
                // Find checkboxes for this attribute
                document.querySelectorAll(`.term-check[data-attr-id="${attr.id}"]:checked`).forEach(chk => {
                    selectedTerms.push(chk.getAttribute('data-term-name'));
                });
                if (selectedTerms.length) {
                    groups.push({ id: attr.id, name: attr.name, terms: selectedTerms });
                }
            });

            if (groups.length === 0) {
                owwcAlert("Pilih setidaknya satu atribut dan satu nilai.");
                return;
            }

            // Cartesian Product Helper
            const combinations = groups.reduce((a, b) => a.flatMap(d => b.terms.map(e => ({ ...d, [b.id]: e }))), [{}]);

            if (combinations.length > 50) {
                owwcAlert(`Kombinasi variasi terlalu banyak (${combinations.length}). Maksimal kombinasi yang diperbolehkan adalah 50 untuk menjaga performa halaman. Harap kurangi jumlah atribut atau nilai yang dicentang.`);
                return;
            }

            // Pertahankan data variasi lama jika kombinasi atributnya sama
            const existingMap = new Map();
            currentVariations.forEach(v => {
                const key = Object.keys(v.attributes).sort().map(k => `${k}:${v.attributes[k]}`).join('|');
                existingMap.set(key, v);
            });

            currentVariations = combinations.map(combo => {
                const key = Object.keys(combo).sort().map(k => `${k}:${combo[k]}`).join('|');
                if (existingMap.has(key)) {
                    return existingMap.get(key);
                }
                return {
                    sku: '',
                    price: document.getElementById('prod-price').value || 0,
                    sale_price: '',
                    stock_qty: 0,
                    attributes: combo
                };
            });

            renderVariationsList();
        });

        function renderVariationsList() {
            updateVariationTabBadge();
            if (!currentVariations.length) {
                variationsList.innerHTML = '<p style="text-align: center; padding: 20px; color: #999;">Klik "Generate Variations" untuk membuat variasi.</p>';
                return;
            }

            let html = `
                <div class="owwc-table-responsive">
                <table class="owwc-admin-table" style="font-size: 13px;">
                    <thead>
                        <tr>
                            <th>Kombinasi</th>
                            <th>SKU</th>
                            <th>Harga (Rp)</th>
                            <th>Diskon (Rp)</th>
                            <th>Stok</th>
                            <th style="width:70px; text-align:center;">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            currentVariations.forEach((v, idx) => {
                const comboDesc = Object.values(v.attributes).join(' / ');
                const saleVal   = v.sale_price !== null && v.sale_price !== undefined ? v.sale_price : '';
                html += `
                    <tr>
                        <td><strong>${escapeHTML(comboDesc)}</strong></td>
                        <td><input type="text" class="owwc-admin-input v-sku" value="${escapeHTML(v.sku)}" data-idx="${idx}" style="padding: 5px 8px;"></td>
                        <td><input type="number" class="owwc-admin-input v-price" value="${escapeHTML(v.price)}" data-idx="${idx}" style="padding: 5px 8px;"></td>
                        <td><input type="number" class="owwc-admin-input v-sale-price" value="${escapeHTML(saleVal)}" data-idx="${idx}" placeholder="Opsional" style="padding: 5px 8px;"></td>
                        <td><input type="number" class="owwc-admin-input v-stock" value="${escapeHTML(v.stock_qty)}" data-idx="${idx}" style="padding: 5px 8px;"></td>
                        <td style="text-align:center;"><button type="button" class="owwc-remove-variation" data-idx="${idx}" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:6px; padding:4px 8px; font-size:11px; font-weight:600; cursor:pointer;">Hapus</button></td>
                    </tr>
                `;
            });

            html += '</tbody></table></div>';
            variationsList.innerHTML = html;

            // Sync data back to currentVariations array in real-time on input
            variationsList.querySelectorAll('input').forEach(input => {
                input.addEventListener('input', (e) => {
                    const idx = parseInt(e.target.getAttribute('data-idx'), 10);
                    let field = 'stock_qty';
                    if (e.target.classList.contains('v-sku')) {
                        field = 'sku';
                    } else if (e.target.classList.contains('v-price')) {
                        field = 'price';
                    } else if (e.target.classList.contains('v-sale-price')) {
                        field = 'sale_price';
                    }
                    currentVariations[idx][field] = e.target.value;
                });
            });

            variationsList.querySelectorAll('.owwc-remove-variation').forEach(btn => {
                btn.addEventListener('click', () => {
                    currentVariations.splice(parseInt(btn.getAttribute('data-idx'), 10), 1);
                    renderVariationsList();
                });
            });
        }

        // Inisialisasi Formulir Edit/Tambah
        async function initForm() {
            toggleProductTypeUI();

            // Tunggu load global attributes selesai untuk membasmi race condition
            await fetchGlobalAttributes();

            if (productId) {
                formTitle.innerText = 'Edit Produk #' + productId;
                submitBtn.innerText = 'Memuat Data...';
                submitBtn.disabled = true;

                try {
                    const res = await fetch(`${apiBase}/${productId}`, {
                        method: 'GET',
                        headers: { 'X-WP-Nonce': nonce, 'Content-Type': 'application/json' }
                    });
                    const product = await res.json();

                    document.getElementById('prod-name').value = product.title;
                    document.getElementById('prod-description').value = product.description || '';
                    document.getElementById('prod-price').value = product.price;
                    document.getElementById('prod-sale-price').value = product.sale_price !== null ? product.sale_price : '';
                    document.getElementById('prod-sku').value = product.sku || '';
                    document.getElementById('prod-stock').value = product.stock_qty;
                    document.getElementById('prod-status').value = product.status || 'publish';
                    document.getElementById('prod-type').value = product.type || 'simple';

                    // Trigger type change UI
                    toggleProductTypeUI();

                    // Load variations if any
                    if (product.variations && product.variations.length > 0) {
                        currentVariations = product.variations;
                        renderVariationsList();

                        // Reconstruct selectedAttributes for UI
                        const attrsMap = {};
                        currentVariations.forEach(v => {
                            Object.entries(v.attributes).forEach(([attrId, termName]) => {
                                if (!attrsMap[attrId]) attrsMap[attrId] = new Set();
                                attrsMap[attrId].add(termName);
                            });
                        });

                        selectedAttributes = [];
                        for (const [attrId, termsSet] of Object.entries(attrsMap)) {
                            const matchedAttr = globalAttributesList.find(a => String(a.id) === String(attrId));
                            const attrName = matchedAttr ? matchedAttr.name : 'Atribut #' + attrId;
                            let mergedTerms = Array.from(termsSet).map(t => ({ name: t, checked: true }));
                            try {
                                const tRes = await fetch(`${owwcSettings.restUrl}owwc/v1/attributes/${attrId}/terms`, {
                                    headers: { 'X-WP-Nonce': nonce }
                                });
                                if (tRes.ok) {
                                    const allTerms = await tRes.json();
                                    if (Array.isArray(allTerms) && allTerms.length > 0) {
                                        mergedTerms = allTerms.map(t => ({
                                            ...t,
                                            checked: termsSet.has(t.name)
                                        }));
                                    }
                                }
                            } catch (err) {
                                // Fallback ke termsSet dari variasi jika fetch gagal
                            }
                            selectedAttributes.push({
                                id: attrId,
                                name: attrName,
                                terms: mergedTerms
                            });
                        }
                        renderSelectedAttributes();
                    }

                    if (product.upsell_ids) {
                        upsellsPicker.hydrateFromIds(product.upsell_ids);
                    }
                    if (product.cross_sell_ids) {
                        crossSellsPicker.hydrateFromIds(product.cross_sell_ids);
                    }
                    if (product.checkout_url) {
                        document.getElementById('prod-checkout-url').value = product.checkout_url;
                    }
                    if (product.whatsapp_url) {
                        document.getElementById('prod-whatsapp-url').value = product.whatsapp_url;
                    }

                    if (product.image_id) {
                        const imgIdInput = document.getElementById('prod-image-id');
                        if (imgIdInput) imgIdInput.value = product.image_id;
                    }
                    if (product.image_url) {
                        const imgInput = document.getElementById('prod-image');
                        if (imgInput) {
                            imgInput.value = product.image_url;
                            imgInput.dataset.removed = 'false';
                        }
                        const previewWrap = document.getElementById('prod-image-preview');
                        const previewImg = document.getElementById('prod-image-thumb');
                        const removeBtn = document.getElementById('prod-remove-image');

                        if (previewImg) previewImg.src = product.image_url;
                        if (previewWrap) previewWrap.style.display = 'block';
                        if (removeBtn) removeBtn.style.display = 'inline-block';
                    }

                    submitBtn.innerText = 'Update Produk';
                    submitBtn.disabled = false;

                    // Load Gallery if any
                    if (product.gallery_ids && product.gallery_ids.length > 0) {
                        document.getElementById('prod-gallery').value = product.gallery_ids.join(',');
                        await renderGalleryContainer(product.gallery_ids);
                    }
                } catch (e) {
                    console.error("Gagal memuat data produk:", e);
                    owwcAlert('Gagal memuat data produk.');
                    submitBtn.innerText = 'Update Produk';
                    submitBtn.disabled = false;
                }
            }
        }

        // --- LINKED PRODUCTS SEARCH PICKER ---
        function createLinkedProductPicker(hiddenId, chipsId, searchId, resultsId) {
            const hiddenInput = document.getElementById(hiddenId);
            const chipsEl = document.getElementById(chipsId);
            const searchInput = document.getElementById(searchId);
            const resultsEl = document.getElementById(resultsId);
            let selectedItems = []; // [{ id, title }]
            let searchTimer = null;

            function syncHidden() {
                if (hiddenInput) {
                    hiddenInput.value = selectedItems.map(item => item.id).join(', ');
                }
            }

            function renderChips() {
                if (!chipsEl) return;
                chipsEl.innerHTML = '';
                selectedItems.forEach((item, idx) => {
                    const chip = document.createElement('span');
                    chip.style.cssText = 'display:inline-flex; align-items:center; gap:6px; padding:4px 10px; background:#eff6ff; color:#1e40af; border:1px solid #bfdbfe; border-radius:9999px; font-size:12px; font-weight:600;';
                    chip.innerHTML = `<span>#${escapeHTML(item.id)} — ${escapeHTML(item.title)}</span><button type="button" aria-label="Hapus" style="background:none; border:none; color:#1e40af; font-weight:700; cursor:pointer; padding:0 2px; font-size:14px; line-height:1;">&times;</button>`;
                    chip.querySelector('button').addEventListener('click', () => {
                        selectedItems.splice(idx, 1);
                        syncHidden();
                        renderChips();
                    });
                    chipsEl.appendChild(chip);
                });
            }

            async function hydrateFromIds(rawIds) {
                const ids = String(rawIds || '').split(',').map(s => parseInt(s.trim(), 10)).filter(n => n > 0);
                if (!ids.length) {
                    selectedItems = [];
                    syncHidden();
                    renderChips();
                    return;
                }
                const loaded = await Promise.all(ids.map(async id => {
                    try {
                        const r = await fetch(`${apiBase}/${id}`, { headers: { 'X-WP-Nonce': nonce } });
                        if (r.ok) {
                            const p = await r.json();
                            return { id: p.id || id, title: p.title || `Produk #${id}` };
                        }
                    } catch (e) {}
                    return { id, title: `Produk #${id}` };
                }));
                selectedItems = loaded;
                syncHidden();
                renderChips();
            }

            async function doSearch(query) {
                if (!resultsEl) return;
                const chosenIds = new Set(selectedItems.map(i => String(i.id)));
                try {
                    const url = `${apiBase}?s=${encodeURIComponent(query)}&per_page=10`;
                    const res = await fetch(url, { headers: { 'X-WP-Nonce': nonce } });
                    const data = await res.json();
                    const items = (data.items || []).filter(p => String(p.id) !== String(productId) && !chosenIds.has(String(p.id)));

                    resultsEl.innerHTML = '';
                    if (!items.length) {
                        resultsEl.innerHTML = '<div style="padding:10px 12px; font-size:12px; color:#64748b;">Tidak ada produk yang cocok.</div>';
                    } else {
                        items.forEach(p => {
                            const btn = document.createElement('button');
                            btn.type = 'button';
                            btn.style.cssText = 'display:flex; justify-content:space-between; align-items:center; width:100%; text-align:left; padding:8px 12px; border:none; border-bottom:1px solid #f1f5f9; background:#fff; cursor:pointer; font-size:13px; color:#0f172a;';
                            const priceLabel = Number(p.price) <= 0 ? 'Hubungi Admin' : `Rp ${Number(p.price).toLocaleString('id-ID')}`;
                            btn.innerHTML = `<span><strong>#${escapeHTML(p.id)}</strong> ${escapeHTML(p.title)}</span><span style="font-size:11px; color:#64748b;">${escapeHTML(priceLabel)}</span>`;
                            btn.addEventListener('mouseenter', () => { btn.style.background = '#f8fafc'; });
                            btn.addEventListener('mouseleave', () => { btn.style.background = '#fff'; });
                            btn.addEventListener('click', () => {
                                selectedItems.push({ id: p.id, title: p.title });
                                syncHidden();
                                renderChips();
                                if (searchInput) searchInput.value = '';
                                resultsEl.style.display = 'none';
                            });
                            resultsEl.appendChild(btn);
                        });
                    }
                    resultsEl.style.display = 'block';
                } catch (e) {
                    resultsEl.style.display = 'none';
                }
            }

            if (searchInput && resultsEl) {
                searchInput.addEventListener('input', () => {
                    clearTimeout(searchTimer);
                    const q = searchInput.value.trim();
                    if (!q) {
                        resultsEl.style.display = 'none';
                        return;
                    }
                    searchTimer = setTimeout(() => doSearch(q), 250);
                });
                searchInput.addEventListener('focus', () => {
                    if (searchInput.value.trim()) {
                        doSearch(searchInput.value.trim());
                    }
                });
                document.addEventListener('click', (e) => {
                    if (!resultsEl.contains(e.target) && e.target !== searchInput) {
                        resultsEl.style.display = 'none';
                    }
                });
            }

            return { hydrateFromIds };
        }

        const upsellsPicker = createLinkedProductPicker('prod-upsells', 'owwc-upsells-chips', 'owwc-upsells-search', 'owwc-upsells-results');
        const crossSellsPicker = createLinkedProductPicker('prod-cross-sells', 'owwc-cross-sells-chips', 'owwc-cross-sells-search', 'owwc-cross-sells-results');

        // Jalankan inisialisasi form
        initForm();

        // Handle Submit
        addForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const pId = document.getElementById('prod-id').value;
            const title = document.getElementById('prod-name').value;
            const description = document.getElementById('prod-description').value;
            const price = document.getElementById('prod-price').value || 0;
            const salePrice = document.getElementById('prod-sale-price').value || '';
            const sku = document.getElementById('prod-sku').value || '';
            const stock = document.getElementById('prod-stock').value || 0;
            const status = document.getElementById('prod-status').value || 'publish';
            const imageInputEl = document.getElementById('prod-image');
            const imageUrl = imageInputEl?.value || '';
            const imageIdRaw = document.getElementById('prod-image-id')?.value || '';
            const imageId = imageIdRaw ? parseInt(imageIdRaw, 10) : null;
            const imageRemoved = imageInputEl?.dataset.removed === 'true';
            const upsellIds = document.getElementById('prod-upsells')?.value || '';
            const crossSellIds = document.getElementById('prod-cross-sells')?.value || '';
            const checkoutUrl = document.getElementById('prod-checkout-url')?.value || '';
            const whatsappUrl = document.getElementById('prod-whatsapp-url')?.value || '';
            const msgEl = document.getElementById('prod-form-message');

            if (!title) return;

            submitBtn.disabled = true;
            submitBtn.innerText = pId ? 'Updating...' : 'Menyimpan...';

            const method = pId ? 'PUT' : 'POST';
            const url = pId ? `${apiBase}/${pId}` : apiBase;

            try {
                const res = await fetch(url, {
                    method: method,
                    headers: {
                        'X-WP-Nonce': nonce,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        title: title,
                        description: description,
                        price: price,
                        sale_price: salePrice,
                        sku: sku,
                        stock_qty: stock,
                        status: status,
                        type: prodType.value,
                        image_id: imageId,
                        image_url: imageUrl,
                        image_removed: imageRemoved,
                        gallery_ids: document.getElementById('prod-gallery')?.value ? document.getElementById('prod-gallery').value.split(',') : [],
                        upsell_ids: upsellIds,
                        cross_sell_ids: crossSellIds,
                        checkout_url: checkoutUrl,
                        whatsapp_url: whatsappUrl,
                        variations: currentVariations
                    })
                });

                if (res.ok) {
                    if (msgEl) {
                        msgEl.innerText = pId ? 'Produk Diperbarui!' : 'Produk Tersimpan!';
                        msgEl.style.display = 'inline';
                    }
                    // Redirect back to list
                    setTimeout(() => {
                        window.location.href = '?page=owwc-products';
                    }, 1000);
                } else {
                    owwcAlert(pId ? 'Gagal memperbarui produk.' : 'Gagal menambahkan produk.');
                    submitBtn.disabled = false;
                    submitBtn.innerText = pId ? 'Update Produk' : 'Simpan Produk';
                }
            } catch (error) {
                owwcAlert('Terjadi kesalahan jaringan.');
                submitBtn.disabled = false;
                submitBtn.innerText = pId ? 'Update Produk' : 'Simpan Produk';
            }
        });
    }

    // ================================================================
    // WordPress Media Library Upload Integration
    // ================================================================
    const uploadBtn = document.getElementById('prod-upload-btn');
    const imageInput = document.getElementById('prod-image');
    const previewWrap = document.getElementById('prod-image-preview');
    const previewImg = document.getElementById('prod-image-thumb');
    const removeBtn = document.getElementById('prod-remove-image');

    let mediaFrame = null;

    if (uploadBtn && typeof wp !== 'undefined' && wp.media) {
        /**
         * Buka WordPress Media Library modal saat tombol "Pilih Gambar" diklik.
         * Hanya gambar (image/*) yang bisa dipilih.
         */
        uploadBtn.addEventListener('click', function (e) {
            e.preventDefault();

            // Reuse frame jika sudah ada
            if (mediaFrame) {
                mediaFrame.open();
                return;
            }

            mediaFrame = wp.media({
                title: 'Pilih Gambar Produk',
                button: { text: 'Gunakan Gambar Ini' },
                multiple: false,
                library: { type: 'image' }
            });

            // Saat gambar dipilih dari media library
            mediaFrame.on('select', function () {
                const attachment = mediaFrame.state().get('selection').first().toJSON();
                // Simpan URL asli (full) ke DB agar tidak 404 jika thumbnail di-regenerate, gunakan medium untuk preview
                const fullUrl = attachment.url || (attachment.sizes && attachment.sizes.full ? attachment.sizes.full.url : '');
                const previewUrl = (attachment.sizes && attachment.sizes.medium)
                    ? attachment.sizes.medium.url
                    : fullUrl;

                imageInput.value = fullUrl;
                imageInput.dataset.removed = 'false';
                const imageIdInput = document.getElementById('prod-image-id');
                if (imageIdInput) imageIdInput.value = attachment.id || '';
                previewImg.src = previewUrl;
                previewWrap.style.display = 'block';
                if (removeBtn) removeBtn.style.display = 'inline-block';
                uploadBtn.textContent = '📷 Ganti Gambar';
            });

            mediaFrame.open();
        });

        // Hapus gambar yang dipilih
        if (removeBtn) {
            removeBtn.addEventListener('click', function (e) {
                e.preventDefault();
                imageInput.value = '';
                imageInput.dataset.removed = 'true';
                const imageIdInput = document.getElementById('prod-image-id');
                if (imageIdInput) imageIdInput.value = '';
                previewImg.src = '';
                previewWrap.style.display = 'none';
                removeBtn.style.display = 'none';
                uploadBtn.textContent = '📷 Pilih Gambar';
            });
        }
    }

    // ================================================================
    // Gallery Management
    // ================================================================
    const galleryBtn = document.getElementById('owwc-add-gallery-btn');
    const galleryContainer = document.getElementById('owwc-gallery-container');
    const galleryInput = document.getElementById('prod-gallery');
    let galleryFrame = null;

    if (galleryBtn && typeof wp !== 'undefined' && wp.media) {
        galleryBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (galleryFrame) {
                galleryFrame.open();
                return;
            }

            galleryFrame = wp.media({
                title: 'Pilih Galeri Produk',
                button: { text: 'Tambahkan ke Galeri' },
                multiple: true,
                library: { type: 'image' }
            });

            galleryFrame.on('select', () => {
                const selections = galleryFrame.state().get('selection');
                let currentIds = galleryInput.value ? galleryInput.value.split(',') : [];

                selections.forEach(attachment => {
                    const id = attachment.id.toString();
                    if (!currentIds.includes(id)) {
                        currentIds.push(id);
                    }
                });

                galleryInput.value = currentIds.join(',');
                renderGalleryContainer(currentIds);
            });

            galleryFrame.open();
        });
    }

    async function renderGalleryContainer(ids) {
        if (!galleryContainer) return;
        galleryContainer.innerHTML = '';

        if (!ids || ids.length === 0) return;

        try {
            // Batch fetch media metadata dari WordPress REST API (hanya 1 HTTP request)
            const res = await fetch(window.owwcBuildRestUrl('wp/v2/media', { include: ids.join(',') }), {
                headers: { 'X-WP-Nonce': nonce }
            });
            if (!res.ok) throw new Error("Gagal memuat detail galeri");
            const mediaList = await res.json();

            // Petakan respons ke map ID -> Media
            const mediaMap = {};
            mediaList.forEach(media => {
                mediaMap[media.id] = media;
            });

            // Render sesuai urutan ID asli
            ids.forEach(id => {
                const media = mediaMap[id];
                if (!media) return;

                const url = (media.media_details && media.media_details.sizes && media.media_details.sizes.thumbnail)
                    ? media.media_details.sizes.thumbnail.source_url
                    : media.source_url;

                const item = document.createElement('div');
                item.className = 'owwc-gallery-item';
                item.style.position = 'relative';
                item.style.aspectRatio = '1/1';
                item.style.borderRadius = '4px';
                item.style.overflow = 'hidden';
                item.style.border = '1px solid #ddd';

                item.innerHTML = `
                    <img src="${escapeHTML(url)}" style="width:100%; height:100%; object-fit:cover;">
                    <button type="button" class="owwc-remove-gallery-item" data-id="${id}" style="position:absolute; top:2px; right:2px; background:rgba(255,0,0,0.7); color:white; border:none; border-radius:50%; width:18px; height:18px; font-size:12px; cursor:pointer; display:flex; align-items:center; justify-content:center;">&times;</button>
                `;
                galleryContainer.appendChild(item);

                item.querySelector('.owwc-remove-gallery-item').addEventListener('click', (e) => {
                    e.preventDefault();
                    const newIds = galleryInput.value.split(',').filter(item_id => item_id != id);
                    galleryInput.value = newIds.join(',');
                    renderGalleryContainer(newIds);
                });
            });
        } catch (e) {
            console.error("Error loading gallery images", e);
        }
    }

    /**
     * Helper: Reset preview gambar setelah form submit berhasil.
     */
    function resetImagePreview() {
        if (imageInput) imageInput.value = '';
        if (previewImg) previewImg.src = '';
        if (previewWrap) previewWrap.style.display = 'none';
        if (removeBtn) removeBtn.style.display = 'none';
        if (uploadBtn) uploadBtn.textContent = '📷 Pilih Gambar';

        if (galleryInput) galleryInput.value = '';
        if (galleryContainer) galleryContainer.innerHTML = '';
    }

    // Patch form reset agar juga mereset preview gambar
    const origFormReset = addForm ? addForm.reset.bind(addForm) : null;
    if (addForm) {
        const originalResetFn = addForm.reset;
        addForm.reset = function () {
            originalResetFn.call(this);
            resetImagePreview();
        };
    }
});
