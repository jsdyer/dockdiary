// Mobi's standard rates in cents. Keep separate from the live station data.
// https://www.mobibikes.ca/en/offers-subscription, reviewed 2027-01-01.
export const rates = {
  ebike: {unlock: 200, perMinute: 39, included: 0},
  classic: {unlock: 125, perMinute: 29, included: 30},
};
export const monthly = {pass: 4900, perMinute: 29};
export const maximumMinutes = 16 * 60; // Mobi rental terms, section 2.5

export function compareRides(bike, first, second, withTax = true) {
  if (!Object.hasOwn(rates, bike)) throw new RangeError('Choose a Mobi bike type.');
  if (![first, second].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new RangeError('Enter a positive whole number of minutes for each leg.');
  }
  const total = first + second;
  if (total > maximumMinutes) throw new RangeError('Keep the single ride within 16 hours (960 minutes).');
  const rate = rates[bike];
  // Estimate tax once on each scenario's combined usage fee. Round half up.
  const cost = cents => withTax ? cents + Math.floor((cents + 10) / 20) : cents;
  const over = minutes => Math.max(0, minutes - rate.included);
  const compare = (one, two) => ({one: cost(one), two: cost(two), difference: cost(two) - cost(one)});
  const timeCost = total * rate.perMinute;
  return {
    total,
    pay: compare(rate.unlock + timeCost, 2 * rate.unlock + timeCost),
    pass: compare(over(total) * monthly.perMinute, (over(first) + over(second)) * monthly.perMinute),
  };
}
