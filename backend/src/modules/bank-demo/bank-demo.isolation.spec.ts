import { readFileSync } from 'fs';
import { join } from 'path';

describe('Bank demo isolation (static)', () => {
  it('does not reference fulfillPaidOrder or PaymentsService', () => {
    const root = join(__dirname);
    const files = [
      'bank-demo.service.ts',
      'bank-demo.controller.ts',
      'bank-demo.module.ts',
    ];
    for (const file of files) {
      const src = readFileSync(join(root, file), 'utf8');
      expect(src).not.toMatch(/fulfillPaidOrder/);
      expect(src).not.toMatch(/PaymentsService/);
      expect(src).not.toMatch(/BogPaymentProvider/);
      expect(src).not.toMatch(/paymentOrder\.update/);
    }
  });
});