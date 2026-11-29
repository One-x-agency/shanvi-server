const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Order = require('../src/models/orderSchema');
const Pallet = require('../src/models/palletSchema');
const Party = require('../src/models/partySchema');
const Counter = require('../src/models/counterSchema');

const id = () => new mongoose.Types.ObjectId();

function validOrder(overrides = {}) {
  return {
    customOrderId: 'ORD-0001',
    source: id(),
    sourceModel: 'ProductionHouse',
    transactionType: 'order',
    party_id: id(),
    factory_id: id(),
    items: [{ paletSize: '48x40', quantity: 10 }],
    ...overrides,
  };
}

describe('Order model', () => {
  it('accepts a valid order and defaults inventory fields to 0', () => {
    const o = new Order(validOrder());
    assert.equal(o.validateSync(), undefined);
    assert.equal(o.film_white, 0);
    assert.equal(o.angle_board_48, 0);
    assert.equal(o.cap_hit, '0');
    assert.equal(o.disabled, false);
    assert.ok(o.date instanceof Date);
  });

  it('requires the order id, source, party and factory', () => {
    const err = new Order({ items: [] }).validateSync();
    for (const f of ['customOrderId', 'source', 'sourceModel', 'transactionType', 'party_id', 'factory_id']) {
      assert.ok(err.errors[f], `expected error on ${f}`);
    }
  });

  it('only allows known source models and transaction types', () => {
    const err = new Order(validOrder({ sourceModel: 'Warehouse', transactionType: 'refund' })).validateSync();
    assert.ok(err.errors.sourceModel);
    assert.ok(err.errors.transactionType);
  });

  it('requires pallet size and quantity on every item', () => {
    const err = new Order(validOrder({ items: [{ paletSize: '48x40' }] })).validateSync();
    assert.ok(err.errors['items.0.quantity']);
  });
});

describe('Pallet model', () => {
  it('trims the name and requires it with a clear message', () => {
    assert.equal(new Pallet({ name: '  48x40 ' }).name, '48x40');
    const err = new Pallet({}).validateSync();
    assert.equal(err.errors.name.message, 'Pallet name/size is required.');
  });
});

describe('Party model', () => {
  it('requires a name and stores factory references', () => {
    assert.ok(new Party({}).validateSync().errors.name);
    const p = new Party({ name: 'Acme', factory_ids: [id(), id()] });
    assert.equal(p.validateSync(), undefined);
    assert.equal(p.factory_ids.length, 2);
  });
});

describe('Counter model', () => {
  it('starts sequences at 0', () => {
    const c = new Counter({ _id: 'orderId' });
    assert.equal(c.validateSync(), undefined);
    assert.equal(c.sequence_value, 0);
  });
});
