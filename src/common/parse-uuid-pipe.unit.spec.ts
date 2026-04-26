import { BadRequestException, ParseUUIDPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

describe('ParseUUIDPipe (Nest built-in)', () => {
  const pipe = new ParseUUIDPipe({ version: '4' });

  it('transforms a valid v4 uuid', async () => {
    const id = '0a35dd62-e09f-444b-a628-f4e7c6954f57';
    await expect(pipe.transform(id, { type: 'param' } as any)).resolves.toBe(
      id,
    );
  });

  it('rejects invalid string with BadRequestException', async () => {
    await expect(
      pipe.transform('not-a-uuid', { type: 'param' } as any),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects malformed near-uuid', async () => {
    await expect(
      pipe.transform('0a35dd62-e09f-444b-a628', { type: 'param' } as any),
    ).rejects.toThrow(BadRequestException);
  });
});
