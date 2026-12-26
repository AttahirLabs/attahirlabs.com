// Work entirely in this document. Dollar and percentage inputs use integer cents
// and basis points. Bounds keep intermediate products within safe integers.
(() => {
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const quantity = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const money = (cents) => dollars.format(cents / 100);
  const units = (n) => quantity.format(n) + (n === 1 ? ' unit' : ' units');
  const rounded = (n, d) => Math.floor((2 * n + d) / (2 * d));
  function parse(field) {
    const text = field.value.trim();
    const scale = Number(field.dataset.scale);
    if (!text && !field.required) return null;
    const numeric = scale === 1 ? /^\d+$/ : /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/;
    if (!numeric.test(text)) return NaN;
    const [whole, part = ''] = text.split('.');
    const value = Number(whole) * scale + Number(part.padEnd(2, '0'));
    return Number.isSafeInteger(value) &&
      value >= Number(field.dataset.min) &&
      value <= Number(field.dataset.max)
      ? value
      : NaN;
  }
  function evaluate(kind, data) {
    switch (kind) {
      case 'cover': {
        const { available, sold, period, ahead } = data;
        if (!available)
          return ['No stock available', '0 units left', 'Check incoming orders before deciding what to buy.'];
        if (!sold)
          return [
            'No sales recorded',
            'Pace unknown',
            'Check that the variant was available during this period. Try a longer period with representative sales.',
          ];
        const cover = (available * period) / sold;
        const projected = Math.min(available, Math.floor((sold * ahead) / period));
        const pace = Math.ceil(available / ahead);
        const weeks = cover < 0.01 ? 'Under 0.01' : quantity.format(cover);
        const sales = sold / period < 0.01 ? 'Under 0.01' : quantity.format(sold / period);
        return [
          'Estimated time to sell out',
          weeks + (weeks === '1' ? ' week' : ' weeks'),
          sales +
            ' sold per week. After ' +
            ahead +
            (ahead === 1 ? ' week, ' : ' weeks, ') +
            units(available - projected) +
            ' left. To sell out on time, aim for ' +
            units(pace) +
            ' a week.',
        ];
      }
      case 'floor': {
        const { price, cost, margin, discount } = data;
        const floor = Math.ceil((cost * 10000) / (10000 - margin));
        const sale = rounded(price * (10000 - discount), 10000);
        if (floor > price)
          return [
            'Minimum for this margin',
            money(floor),
            'Even the regular price is below this floor. Check the item cost, price or margin before offering a discount.',
          ];
        const protectedPrice = Math.max(sale, floor);
        const marginText =
          sale < floor ? 'The floor raises it to ' + money(floor) + '.' : 'This meets your margin target.';
        return [
          'Minimum for this margin',
          money(floor),
          'The planned price is ' +
            money(sale) +
            '. ' +
            marginText +
            ' Gross profit at ' +
            money(protectedPrice) +
            ' is ' +
            money(protectedPrice - cost) +
            ' per unit.',
        ];
      }
      case 'landed': {
        const { received, damaged, goods, inbound, entry } = data;
        const sellable = received - damaged;
        if (sellable <= 0) return null;
        const total = goods + inbound + (entry ?? 0);
        const amount = rounded(total, sellable);
        return [
          entry === null ? 'Known subtotal per sellable unit' : 'Landed cost per sellable unit',
          !amount && total ? 'Under $0.01' : money(amount),
          money(total) +
            ' across ' +
            units(sellable) +
            '. ' +
            (entry === null
              ? 'Duty and entry fees are pending. This is a subtotal.'
              : 'Includes the entry charges you entered.'),
        ];
      }
      default:
        throw new Error('Unknown worksheet');
    }
  }
  function wire(box) {
    const fields = [...box.querySelectorAll('input')];
    const reset = box.querySelector('[data-reset]');
    const result = box.querySelector('.sheet-result');
    function update() {
      const data = {};
      for (const field of fields) {
        field.removeAttribute('aria-invalid');
        const value = parse(field);
        data[field.dataset.number] = value;
        if (Number.isNaN(value)) field.setAttribute('aria-invalid', 'true');
      }
      const first = fields.find((field) => field.hasAttribute('aria-invalid'));
      let values;
      if (first) {
        const scale = Number(first.dataset.scale),
          min = quantity.format(first.dataset.min / scale),
          max = quantity.format(first.dataset.max / scale);
        const text = scale === 1 ? 'a whole number' : 'a number with up to two decimal places';
        values = [
          'Check ' + first.labels[0].textContent.toLowerCase(),
          '',
          'Enter ' + text + ' from ' + min + ' to ' + max + '. Use digits without commas or symbols.',
        ];
      } else {
        values = evaluate(box.dataset.sheet, data);
        if (!values) {
          fields.find((field) => field.dataset.number === 'damaged').setAttribute('aria-invalid', 'true');
          values = [
            'Check the quantities',
            '',
            'At least one unit must be sellable. Unsellable units must be fewer than units received.',
          ];
        }
      }
      const answer = values[1];
      result.classList.toggle('is-error', !answer);
      const parts = values.map((text, i) => {
        const el = document.createElement(i === 1 ? 'b' : 'span');
        el.textContent = text;
        return el;
      });
      result.replaceChildren(...parts);
    }
    for (const field of fields) field.addEventListener('input', update);
    reset.addEventListener('click', () => {
      for (const field of fields) field.value = field.defaultValue;
      update();
    });
    update();
    box.querySelector('[data-paper]').hidden = true;
    for (const control of box.querySelectorAll('[hidden]:not([data-paper])')) control.hidden = false;
  }
  for (const box of document.querySelectorAll('.worksheet')) wire(box);
})();
