const STORAGE_PRODUCTS = 'caderno_acai_produtos_v1';
const STORAGE_SALES = 'caderno_acai_vendas_v1';

const DEFAULT_PRODUCTS = [
  'Picolé cobertura',
  'Picolé no palito',
  'Picolé popular',
  'Moreninha',
  'Cascão trufado',
  'Marujinho',
  'Pinta-língua',
  'Sorvete cascão',
  'Casquinha',
  'Açaí',
  'Cestinha',
  'Sorvete na bola',
  'Pirulito Pop',
  'Pote 1 litro',
  'Pote 500 ml',
  'Pote 200 ml',
  'Sundae',
  'Sorvete no peso'
];

const savedProducts = JSON.parse(localStorage.getItem(STORAGE_PRODUCTS));
let products = Array.isArray(savedProducts) && savedProducts.length > 0
  ? savedProducts
  : [...DEFAULT_PRODUCTS];

if (!Array.isArray(savedProducts) || savedProducts.length === 0) {
  localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products));
}

let sales = JSON.parse(localStorage.getItem(STORAGE_SALES) || '[]');
let editingSaleId = null;

const byId = id => document.getElementById(id);
const today = new Date().toISOString().slice(0, 10);
byId('saleDate').value = today;
byId('filterDate').value = today;

const formatMoney = value => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateBR = value => new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR');
function moneyToNumber(text) { return Number(String(text).replace(/\./g, '').replace(',', '.').replace(/[^0-9.]/g, '')); }
function save() { localStorage.setItem(STORAGE_PRODUCTS, JSON.stringify(products)); localStorage.setItem(STORAGE_SALES, JSON.stringify(sales)); }
function toast(message) { const el = byId('toast'); el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2500); }

function renderProducts() {
  const select = byId('saleProduct');
  select.innerHTML = '<option value="">Selecione um produto</option>' + products.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
  byId('productList').innerHTML = products.length
    ? products.map((p, i) => `
        <li>
          <span>${escapeHtml(p)}</span>
          <span class="product-actions">
            <button class="edit-product" data-edit-product="${i}" type="button">Editar</button>
            <button class="remove-product" data-product="${i}" type="button">Excluir</button>
          </span>
        </li>
      `).join('')
    : '<li>Nenhum produto cadastrado ainda.</li>';
}

function selectedSales() {
  return sales.filter(s => s.date === byId('filterDate').value).sort((a, b) => b.createdAt - a.createdAt);
}

function row(s, printable = false) {
  return `
    <tr>
      <td>${dateBR(s.date)}</td>
      <td>${escapeHtml(s.product)}</td>
      <td>${s.quantity}</td>
      <td>${formatMoney(s.value)}</td>
      <td>${escapeHtml(s.note || '—')}</td>
      ${printable ? '' : `
        <td class="print-hide">
          <button type="button" class="edit-sale" data-edit-sale="${s.id}">Editar</button>
          <button type="button" class="delete-sale" data-sale="${s.id}">Apagar</button>
        </td>
      `}
    </tr>
  `;
}

function renderSales() {
  const list = selectedSales();
  const total = list.reduce((sum, s) => sum + s.value, 0);
  const items = list.reduce((sum, s) => sum + s.quantity, 0);
  byId('salesTable').innerHTML = list.map(s => row(s)).join('');
  byId('emptySales').hidden = list.length > 0;
  byId('dailyTotal').textContent = formatMoney(total);
  byId('dailyItems').textContent = items;
  byId('dailyOrders').textContent = list.length;
  atualizarTotalVendasMes();
}

function escapeHtml(value) {
  const node = document.createElement('span');
  node.textContent = value;
  return node.innerHTML;
}

function resetSaleForm() {
  const activeDate = byId('filterDate').value || today;
  editingSaleId = null;
  byId('saleForm').reset();
  byId('saleDate').value = activeDate;
  byId('saleQuantity').value = 1;
  const submitBtn = byId('saleForm').querySelector('button[type="submit"]');
  if (submitBtn) submitBtn.textContent = 'Salvar anotação';
}

byId('productForm').addEventListener('submit', event => {
  event.preventDefault();
  const name = byId('productName').value.trim();
  if (!name) return;
  if (products.some(p => p.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    return toast('Este produto já foi cadastrado.');
  }
  products.push(name);
  save();
  renderProducts();
  byId('productName').value = '';
  toast('Produto cadastrado!');
});

byId('productList').addEventListener('click', event => {
  const editIndex = event.target.dataset.editProduct;
  if (editIndex !== undefined) {
    const idx = Number(editIndex);
    const currentName = products[idx];
    const updated = prompt('Editar nome do produto:', currentName);
    if (updated === null) return;
    const cleanName = updated.trim();
    if (!cleanName) return toast('Informe um nome válido.');
    const duplicated = products.some((p, i) => i !== idx && p.toLocaleLowerCase() === cleanName.toLocaleLowerCase());
    if (duplicated) return toast('Já existe um produto com este nome.');
    products[idx] = cleanName;
    save();
    renderProducts();
    return toast('Produto atualizado!');
  }

  const index = event.target.dataset.product;
  if (index === undefined) return;
  products.splice(Number(index), 1);
  save();
  renderProducts();
  toast('Produto excluído.');
});

byId('saleForm').addEventListener('submit', event => {
  event.preventDefault();
  const value = moneyToNumber(byId('saleValue').value);
  const quantity = Number(byId('saleQuantity').value);
  const date = byId('saleDate').value;
  const product = byId('saleProduct').value;
  const note = byId('saleNote').value.trim();

  if (!product) return toast('Selecione um produto.');
  if (!(value > 0) || !(quantity > 0)) return toast('Informe uma quantidade e um valor válidos.');

  if (editingSaleId !== null) {
    sales = sales.map(s => s.id === editingSaleId
      ? { ...s, date, product, quantity, value, note }
      : s
    );
    save();
    byId('filterDate').value = date;
    resetSaleForm();
    renderSales();
    return toast('Anotação atualizada!');
  }

  sales.push({
    id: Date.now(),
    date,
    product,
    quantity,
    value,
    note,
    createdAt: Date.now()
  });
  save();
  byId('filterDate').value = date;
  resetSaleForm();
  renderSales();
  toast('Pedido anotado com sucesso!');
});

byId('filterDate').addEventListener('change', renderSales);

byId('salesTable').addEventListener('click', event => {
  const editId = event.target.dataset.editSale;
  if (editId) {
    const saleToEdit = sales.find(s => s.id === Number(editId));
    if (!saleToEdit) return;
    editingSaleId = saleToEdit.id;
    byId('saleDate').value = saleToEdit.date;
    byId('saleProduct').value = saleToEdit.product;
    byId('saleQuantity').value = saleToEdit.quantity;
    byId('saleValue').value = String(saleToEdit.value.toFixed(2)).replace('.', ',');
    byId('saleNote').value = saleToEdit.note || '';
    const submitBtn = byId('saleForm').querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.textContent = 'Atualizar anotação';
    byId('saleForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return toast('Editando anotação...');
  }

  const id = event.target.dataset.sale;
  if (!id) return;
  if (editingSaleId === Number(id)) resetSaleForm();
  sales = sales.filter(s => s.id !== Number(id));
  save();
  renderSales();
  toast('Anotação apagada.');
});

byId('printReport').addEventListener('click', () => {
  const dataFiltro = byId('filterDate').value;
  const list = selectedSales();
  const total = list.reduce((sum, s) => sum + s.value, 0);
  const items = list.reduce((sum, s) => sum + s.quantity, 0);

  const linhas = list.length
    ? list.map(s => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${dateBR(s.date)}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(s.product)}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">${s.quantity}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${formatMoney(s.value)}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(s.note || '—')}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="5" style="padding: 12px; border: 1px solid #ddd; text-align: center;">Nenhuma venda anotada neste dia.</td></tr>';

  const relatorio = document.createElement('div');
  relatorio.style.padding = '24px';
  relatorio.style.fontFamily = 'Arial, sans-serif';
  relatorio.style.color = '#2b131d';
  relatorio.innerHTML = `
    <h2 style="margin: 0 0 4px;">Caderno Virtual — Açaí & Sorveteria</h2>
    <p style="margin: 0 0 16px; color: #666;">Data: ${dateBR(dataFiltro)}</p>
    <div style="display: flex; gap: 16px; margin-bottom: 20px;">
      <div style="padding: 10px 14px; border: 1px solid #ddd; border-radius: 6px;">
        <small>Vendas do dia</small><br><strong>${formatMoney(total)}</strong>
      </div>
      <div style="padding: 10px 14px; border: 1px solid #ddd; border-radius: 6px;">
        <small>Produtos vendidos</small><br><strong>${items}</strong>
      </div>
      <div style="padding: 10px 14px; border: 1px solid #ddd; border-radius: 6px;">
        <small>Pedidos anotados</small><br><strong>${list.length}</strong>
      </div>
    </div>
    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
      <thead>
        <tr style="background: #f5eef2;">
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Data</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Produto</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: center;">Qtd</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: right;">Valor</th>
          <th style="padding: 8px; border: 1px solid #ddd; text-align: left;">Obs.</th>
        </tr>
      </thead>
      <tbody>${linhas}</tbody>
    </table>
  `;

  html2pdf().set({
    margin: 10,
    filename: `caderno-virtual-${dataFiltro}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  }).from(relatorio).save();

  toast('PDF exportado!');
});

function atualizarTotalVendasMes() {
  const vendas = JSON.parse(localStorage.getItem(STORAGE_SALES)) || [];

  const hoje = new Date();
  const anoAtual = hoje.getFullYear();
  const mesAtual = String(hoje.getMonth() + 1).padStart(2, '0');

  let totalMes = 0;

  vendas.forEach(venda => {
    if (venda.date && venda.date.startsWith(`${anoAtual}-${mesAtual}`)) {
      totalMes += Number(venda.value) || 0;
    }
  });

  const elementoTotal = document.getElementById('totalVendasMes');
  if (elementoTotal) {
    elementoTotal.textContent = totalMes.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}

renderProducts();
renderSales();
window.addEventListener('DOMContentLoaded', atualizarTotalVendasMes);