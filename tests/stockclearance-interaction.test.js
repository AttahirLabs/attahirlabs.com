const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const root = 'apps/stockclearance/';
const html = fs.readFileSync(root + 'index.html', 'utf8');
const inputs = [...html.matchAll(/<input id="(\w+)" type="number"[^>]* value="([\d.]+)"/g)].map(([,id,value]) => ({
  id, valueAsNumber: Number(value), validity: {valid:true},
  setAttribute(name,v) { this[name] = v; },
  closest() { return {textContent:this.id}; },
}));
assert.deepEqual(inputs.map(f=>f.id), ['units','cost','retail','discount']);
const output = Object.fromEntries(['tied','unit-sale','total','difference'].map(id=>[id,{dataset:{}}]));
const error = {}, results = {}, link = {}, editor = {hidden:true};
const calculator = {
  querySelectorAll: () => inputs,
  querySelector: s => ({'#calc-error':error,dl:results,'.calc-fields':editor})[s],
  addEventListener(event,fn) { this[event]=fn; },
};
const makeRow = (price,age,percent) => ({
  dataset:{original:price},
  cells:[{hasAttribute:()=>age},{},{},{hasAttribute:()=>percent,textContent:'$80'}],
});
const flash = makeRow(80,false,false);
const staged = makeRow(100,true,true);
const options = [5,15,25].map((discount,i)=>({
  dataset:{discount},textContent:['Day 30','Day 91','Day 151'][i],
  setAttribute(name,v) { this[name]=v; },
}));
const group = {
  children:options,
  closest:()=>({querySelectorAll:()=>[staged,flash]}),
  addEventListener(event,fn) { this[event]=fn; },
};
const document = {
  querySelectorAll:()=>[group],
  getElementById:id=>id==='calculator'?calculator:output[id],
  querySelector:()=>link,
};
vm.runInNewContext(fs.readFileSync(root+'clearance.js','utf8'),{document,URLSearchParams,location:{search:''}});
for (const [i,price] of [[2,'$75'],[0,'$95'],[1,'$85']]) {
  group.click({target:{closest:()=>options[i]}});
  assert.equal(staged.cells[2].textContent,price);
  assert.equal(staged.cells[0].textContent,options[i].textContent);
  assert.equal(staged.cells[3].textContent,options[i].dataset.discount+'%');
  assert.equal(flash.cells[3].textContent,'$80');
  assert.deepEqual(options.filter(b=>b['aria-pressed']==='true'),[options[i]]);
}
assert.equal(link.hidden,false);
assert.equal(editor.hidden,false);
const values=()=>Object.values(output).map(el=>el.textContent);
assert.deepEqual(values(),['$800.00','$40.00','$1,600.00','$800.00']);
[3,20,12.35,50].forEach((n,i)=>inputs[i].valueAsNumber=n);
calculator.input();
assert.deepEqual(values(),['$60.00','$6.18','$18.54','-$41.46']);
assert.equal(output.difference.dataset.loss,'true');
inputs[3].validity.valid=false;
inputs[3].validationMessage='Invalid discount';
calculator.input();
assert.equal(results.hidden,true);
assert.equal(error.hidden,false);
assert.match(error.textContent,/Invalid discount/);
inputs[3].validity.valid=true;
inputs[3].valueAsNumber=100;
calculator.input();
assert.equal(results.hidden,false);
assert.equal(error.hidden,true);
assert.equal(output.total.textContent,'$0.00');
inputs[0].valueAsNumber=0;
calculator.input();
assert.equal(output.difference.textContent,'$0.00');
assert.equal(output.difference.dataset.loss,'false');
