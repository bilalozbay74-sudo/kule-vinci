import test from 'node:test';
import assert from 'node:assert/strict';
import { residentKind, createFlight, stepFlights, flightPos, FLIGHT_TIME } from '../src/residents.js';

test('kata göre geliş şekli', () => {
  assert.equal(residentKind(1), 'umbrella');
  assert.equal(residentKind(50), 'umbrella');
  assert.equal(residentKind(51), 'parachute');
  assert.equal(residentKind(100), 'parachute');
  assert.equal(residentKind(101), 'astronaut');
  assert.equal(residentKind(225), 'astronaut');
});

test('uçuş başta çıkış noktasında, sonda pencerede', () => {
  const f = createFlight({ kind: 'umbrella', from: { x: -300, y: 900 }, to: { x: 20, y: 400 } });
  const a = flightPos(f);
  assert.ok(Math.abs(a.x + 300) < 1e-6 && Math.abs(a.y - 900) < 1e-6);
  f.t = FLIGHT_TIME;
  const b = flightPos(f);
  assert.ok(Math.abs(b.x - 20) < 1e-6 && Math.abs(b.y - 400) < 1e-6);
});

test('sakin süre dolunca varır, gecikme hesaba katılır', () => {
  let flights = [
    createFlight({ kind: 'umbrella', from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }),
    createFlight({ kind: 'umbrella', from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, delay: 0.25 }),
  ];
  let r = stepFlights(flights, FLIGHT_TIME - 0.01);
  assert.equal(r.arrived.length, 0);
  r = stepFlights(r.flights, 0.02);
  assert.equal(r.arrived.length, 1);
  r = stepFlights(r.flights, 0.25);
  assert.equal(r.arrived.length, 1);
  assert.equal(r.flights.length, 0);
});

test('kaçan sakin sayılmaz ve kaybolur', () => {
  const f = createFlight({ kind: 'parachute', from: { x: 0, y: 0 }, to: { x: 1, y: 1 } });
  let r = stepFlights([f], 1);
  r.flights[0].fleeing = true;
  let arrived = 0;
  for (let i = 0; i < 40; i++) { r = stepFlights(r.flights, 0.1); arrived += r.arrived.length; }
  assert.equal(arrived, 0);
  assert.equal(r.flights.length, 0);
});
