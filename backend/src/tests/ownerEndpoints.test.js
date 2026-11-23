import { describe, it } from 'node:test';
import assert from 'node:assert';

describe('Customer / Owner API Endpoints & Data Isolation', () => {
  it('Customer receives only their owned vehicles (Rajesh Sharma 9876543210)', async () => {
    const { getOwnerVehicles } = await import('../controllers/ownerController.js');

    const req = { query: { ownerPhone: '9876543210' } };
    let jsonResult = null;
    const res = {
      json: (data) => { jsonResult = data; },
      status: () => res,
    };

    getOwnerVehicles(req, res);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.count, 2); // Owns GJ-01-AB-1234 & GJ-01-CD-5678
    assert.strictEqual(jsonResult.data[0].regNumber, 'GJ-01-AB-1234');
    assert.strictEqual(jsonResult.data[1].regNumber, 'GJ-01-CD-5678');
  });

  it('Customer cannot access vehicles belonging to other owners (Data Isolation)', async () => {
    const { getOwnerVehicleDashboard } = await import('../controllers/ownerController.js');

    // Priya Patel's car is veh-003. Rajesh Sharma (9876543210) tries to access it
    const req = {
      params: { id: 'veh-003' },
      query: { ownerPhone: '9876543210' },
    };

    let statusCode = 200;
    let jsonResult = null;
    const res = {
      status: (code) => {
        statusCode = code;
        return res;
      },
      json: (data) => { jsonResult = data; },
    };

    getOwnerVehicleDashboard(req, res);
    assert.strictEqual(statusCode, 403);
    assert.strictEqual(jsonResult.success, false);
  });

  it('Owner dashboard returns critical safety hazard banner when present', async () => {
    const { getOwnerVehicleDashboard } = await import('../controllers/ownerController.js');

    // Honda City veh-002 has a critical front brake pad alert (<2.0mm)
    const req = {
      params: { id: 'veh-002' },
      query: { ownerPhone: '9876543210' },
    };

    let jsonResult = null;
    const res = {
      json: (data) => { jsonResult = data; },
      status: () => res,
    };

    getOwnerVehicleDashboard(req, res);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.data.healthState, 'CRITICAL_HAZARD');
    assert.strictEqual(jsonResult.data.criticalAlerts.length >= 1, true);
    assert.strictEqual(jsonResult.data.criticalAlerts[0].component, 'Brakes');
  });

  it('Trends endpoint returns chronological inspection sessions and progression', async () => {
    const { getOwnerVehicleTrends } = await import('../controllers/ownerController.js');

    const req = {
      params: { id: 'veh-001' },
      query: { ownerPhone: '9876543210', range: 'all' },
    };

    let jsonResult = null;
    const res = {
      json: (data) => { jsonResult = data; },
      status: () => res,
    };

    getOwnerVehicleTrends(req, res);
    assert.strictEqual(jsonResult.success, true);
    assert.strictEqual(jsonResult.totalPoints >= 1, true);
    assert.strictEqual(jsonResult.data[0].ruleVersion, 'v1.0.2');
  });
});
