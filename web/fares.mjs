import {compareRides, monthly, rates} from './mobi.mjs';

const el = id => document.getElementById(id);
const dollars = cents => '$' + (cents / 100).toFixed(2);
function updateFares() {
  const bike = el('fare-bike').value;
  const first = el('fare-first').valueAsNumber;
  const second = el('fare-second').valueAsNumber;
  const taxed = el('fare-tax').checked;
  const {unlock, perMinute, included} = rates[bike];
  const passRate = included
    ? 'Each classic ride includes ' + included + ' minutes, then costs ' + dollars(monthly.perMinute) + '/min.'
    : 'E-bikes cost ' + dollars(monthly.perMinute) + '/min from the first minute, even after 30 minutes.';
  el('fare-rules').textContent = 'Pay Per Ride costs ' + dollars(unlock) + ' per unlock plus ' + dollars(perMinute) +
    '/min. With an existing Monthly Pass, there’s no unlock fee. ' + passRate;
  let result;
  try {
    result = compareRides(bike, first, second, taxed);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    el('fare-table').hidden = true;
    el('fare-result').textContent = error.message;
    return;
  }
  el('fare-table').hidden = false;
  el('fare-quote').textContent = 'Ride fees in CAD ' + (taxed ? 'with estimated tax' : 'before tax');
  el('fare-one').textContent = result.total + ' min';
  el('fare-two').textContent = first + ' + ' + second + ' min';
  for (const plan of ['pay', 'pass']) {
    el(plan + '-one').textContent = dollars(result[plan].one);
    el(plan + '-two').textContent = dollars(result[plan].two);
  }
  el('fare-result').textContent = 'Docking costs ' + dollars(result.pay.difference) +
    ' more on Pay Per Ride.' + (result.pass.difference
      ? ' With a Monthly Pass, docking saves ' + dollars(-result.pass.difference) + '.'
      : ' With a Monthly Pass, both options cost the same.');
}
el('fare-controls').addEventListener('input', updateFares);
el('fare-pass-fee').textContent = dollars(monthly.pass);
el('mobi-fares').hidden = false;
updateFares();
