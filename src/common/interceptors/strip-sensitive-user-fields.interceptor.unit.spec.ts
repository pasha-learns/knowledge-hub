import { describe, expect, it } from 'vitest';
import { firstValueFrom, of } from 'rxjs';
import { StripSensitiveUserFieldsInterceptor } from './strip-sensitive-user-fields.interceptor';

describe('StripSensitiveUserFieldsInterceptor', () => {
  it('removes password from object body', async () => {
    const i = new StripSensitiveUserFieldsInterceptor();
    const out = await firstValueFrom(
      i.intercept({} as any, { handle: () => of({ login: 'u', password: 'x' }) } as any),
    );
    expect(out).toEqual({ login: 'u' });
  });

  it('maps arrays and strips per item', async () => {
    const i = new StripSensitiveUserFieldsInterceptor();
    const out = await firstValueFrom(
      i.intercept(
        {} as any,
        { handle: () => of([{ id: 1, password: 'p' }]) } as any,
      ),
    );
    expect(out).toEqual([{ id: 1 }]);
  });

  it('passes through when no password', async () => {
    const i = new StripSensitiveUserFieldsInterceptor();
    const out = await firstValueFrom(
      i.intercept({} as any, { handle: () => of({ a: 1 }) } as any),
    );
    expect(out).toEqual({ a: 1 });
  });
});
