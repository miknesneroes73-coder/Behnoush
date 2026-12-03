import {
  decodeMerchantParameters,
  redsysIsPaid,
  redsysSignaturesMatch,
  signRedsys,
} from './redsys';

describe('Redsys', () => {
  const secret = Buffer.from('00112233445566778899aabbccddeeff0011223344556677', 'hex').toString('base64');

  it('firma y verifica los parámetros del comercio', () => {
    const params = Buffer.from(
      JSON.stringify({ DS_MERCHANT_ORDER: '202600001001', DS_MERCHANT_AMOUNT: '650' }),
    ).toString('base64');
    const signature = signRedsys(params, '202600001001', secret);
    expect(redsysSignaturesMatch(signature, signature)).toBe(true);
    expect(redsysSignaturesMatch(signature, signature.replace(/\+/g, '-').replace(/\//g, '_'))).toBe(true);
    expect(redsysSignaturesMatch(signature, `${signature}x`)).toBe(false);
  });

  it('interpreta el código de respuesta y el número de pedido', () => {
    expect(redsysIsPaid('0000')).toBe(true);
    expect(redsysIsPaid('99')).toBe(true);
    expect(redsysIsPaid('190')).toBe(false);
    const encoded = Buffer.from(JSON.stringify({ Ds_Order: '202600001001', Ds_Response: '0000' })).toString(
      'base64',
    );
    expect(decodeMerchantParameters(encoded).Ds_Order).toBe('202600001001');
  });
});
