// Sample prices and arithmetic only. No persistence or store access.
(() => {
  // The tour can pass one of three fictional variants into the first example.
  // Keep the merchant's store, browser storage and free text out of the demo.
  const requested = new URLSearchParams(location.search).getAll('size');
  if (requested.length === 1 && ['S','L'].includes(requested[0])) {
    const size = requested[0];
    const panel = document.getElementById('demo-panel-0');
    panel.querySelector('.sample-knit strong').textContent = size;
    panel.querySelector('.sub').textContent = 'Size ' + size + ' · ' + (size === 'L' ? 16 : 18) + ' sold this month';
    panel.querySelector('.info').textContent = 'Preview a discount on size ' + size + '. The other sizes stay at $48.';
    for (const row of panel.querySelectorAll('tbody tr')) {
      const selected = row.cells[0].textContent === size;
      if (selected) row.dataset.original = '48';
      else delete row.dataset.original;
      row.cells[2].textContent = selected ? '$36' : '$48';
      row.cells[3].textContent = selected ? '25%' : 'None';
      row.cells[3].toggleAttribute('data-percent', selected);
    }
  }

  for (const group of document.querySelectorAll('.sc .values')) {
    const panel = group.closest('[data-panel]');
    group.addEventListener('click', event => {
      const button = event.target.closest('button[data-discount]');
      if (!button) return;
      const percent = Number(button.dataset.discount);
      for (const option of group.children) option.setAttribute('aria-pressed', String(option === button));
      for (const row of panel.querySelectorAll('tr[data-original]')) {
        const cells = row.cells;
        const price = Number(row.dataset.original) * (100 - percent) / 100;
        cells[2].textContent = '$' + (Number.isInteger(price) ? price : price.toFixed(2));
        if (cells[0].hasAttribute('data-age')) cells[0].textContent = button.textContent;
        if (cells[3].hasAttribute('data-percent')) cells[3].textContent = percent + '%';
      }
    });
    group.hidden = false;
  }

  const calc = document.getElementById('calculator');
  const fields = Array.from(calc.querySelectorAll('input'));
  const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const error = calc.querySelector('#calc-error');
  const results = calc.querySelector('dl');
  function update() {
    const bad = fields.find(f => !f.validity.valid);
    for (const f of fields) f.setAttribute('aria-invalid', String(!f.validity.valid));
    results.hidden = !!bad;
    error.hidden = !bad;
    if (bad) {
      error.textContent = bad.closest('label').textContent + ' — ' + bad.validationMessage;
      return;
    }
    const [units,cost,retail,discount] = fields.map(input => input.valueAsNumber);
    const inventory = Math.round(cost*100)*units;
    const sale = Math.round(Math.round(retail*100)*(100-discount)/100);
    const sales = sale*units;
    document.getElementById('difference').dataset.loss = String(sales < inventory);
    for (const [id,cents] of Object.entries({tied:inventory,'unit-sale':sale,total:sales,difference:sales-inventory})) {
      document.getElementById(id).textContent = money.format(cents/100);
    }
  }
  calc.addEventListener('input',update);
  update();
  calc.querySelector('.calc-fields').hidden = false;
  document.querySelector('a[href="#calculator"]').hidden = false;
})();
