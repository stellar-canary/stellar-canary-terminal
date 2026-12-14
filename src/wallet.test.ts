import assert from 'node:assert/strict';
import test from 'node:test';
import { connectFreighterWallet, signTransactionWithFreighter } from './wallet.ts';

test('connectFreighterWallet supports modern requestAccess, getAddress, and legacy getPublicKey', async () => {
  assert.equal(await connectFreighterWallet({}), null);

  const modern = await connectFreighterWallet({
    freighterApi: {
      requestAccess: async () => ({ address: 'GMODERN123' }),
    },
  });
  assert.equal(modern, 'GMODERN123');

  const addrOnly = await connectFreighterWallet({
    freighterApi: {
      getAddress: async () => ({ address: 'GADDR456' }),
    },
  });
  assert.equal(addrOnly, 'GADDR456');

  const legacy = await connectFreighterWallet({
    freighterApi: {
      getPublicKey: async () => 'GLEGACY789',
    },
  });
  assert.equal(legacy, 'GLEGACY789');
});

test('signTransactionWithFreighter handles modern object and legacy string responses', async () => {
  const signedModern = await signTransactionWithFreighter('RAW_XDR', 'testnet', 'GOWNER', {
    freighterApi: {
      signTransaction: async () => ({ signedTxXdr: 'SIGNED_MODERN_XDR' }),
    },
  });
  assert.equal(signedModern, 'SIGNED_MODERN_XDR');

  const signedLegacy = await signTransactionWithFreighter('RAW_XDR', 'mainnet', undefined, {
    freighterApi: {
      signTransaction: async () => 'SIGNED_LEGACY_XDR',
    },
  });
  assert.equal(signedLegacy, 'SIGNED_LEGACY_XDR');

  await assert.rejects(
    () => signTransactionWithFreighter('RAW_XDR', 'testnet', undefined, {}),
    /not available/i
  );
});
