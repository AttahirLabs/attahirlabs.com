// Sample prices and arithmetic only. No persistence or store access.
(() => {
  for (const group of document.querySelectorAll('.sc .values')) {
    const panel = group.closest('[data-panel]');
    group.addEventListener('click', event => {
      const button = event.target.closest('button[data-discount]');
      if (!button) return;
      const percent = Number(button.dataset.discount);
      for (const option of group.children) option.setAttribute('aria-pressed', String(option === button));
      for (const row of panel.querySelectorAll('tr[data-original]')) {
        const cells = row.cells;
        cells[2].textContent = '$' + Number(row.dataset.original) * (100 - percent) / 100;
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
  calc.hidden = false;
  document.querySelector('a[href="#calculator"]').hidden = false;
})();
