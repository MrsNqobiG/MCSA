import { describe, it, expect, vi, beforeEach } from 'vitest';

/** L942: what the page servers answer when stored words do not open, or when the store itself fails. The stores are stand-ins. */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), ORIGIN: 'https://mcsa.test', CLINICAL_FIELD_KEY: 'a'.repeat(64) } }));
const m = vi.hoisted(() => ({ tellLost: vi.fn(), contactDesk: vi.fn(), answerNote: vi.fn(), decide: vi.fn(), cosign: vi.fn(), tweak: vi.fn() }));
vi.mock('$lib/server/contact', () => ({ tellLost: m.tellLost, contactDesk: m.contactDesk, answerNote: m.answerNote }));
vi.mock('$lib/server/experts', async (real) => ({ ...(await real<object>()), decideVerification: m.decide }));
vi.mock('$lib/server/grootman', async (real) => ({ ...(await real<object>()), coSign: m.cosign, suggestTweak: m.tweak }));
const { NotReadable } = await import('../../src/lib/server/crypto');
const id = '00000000-0000-4000-8000-000000000001';
const staff = (role: string) => ({ session: { accountId: id, handle: 'synthetic', role, staff: true, mfaEnrolled: true, mfaVerified: true, mfaAt: new Date() } });
const post = (body: Record<string, string>) => new Request('https://mcsa.test/x', { method: 'POST', body: new URLSearchParams(body) });
type Out = { status?: number; data?: { message: string }; message?: string };
beforeEach(() => vi.resetAllMocks());

describe('a man whose note is lost: staff tell him', () => {
  const tell = async (noteId: string) => (await import('../../src/routes/admin/contact/+page.server')).actions.tell({ locals: staff('admin'), request: post({ id: noteId }) } as never) as Promise<Out>;
  it('told; told already; the store failed; and a form that is not ours reaches nothing', async () => {
    m.tellLost.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('down'));
    expect(await tell(id)).toMatchObject({ bad: false, message: expect.stringContaining('He is told') });
    expect(await tell(id)).toMatchObject({ status: 409, data: { message: expect.stringContaining('Nothing was sent') } });
    expect(await tell(id)).toMatchObject({ status: 503, data: { message: 'MCSA could not do that. Try again.' } });
    expect(await tell('x')).toMatchObject({ status: 400 });
    expect(m.tellLost.mock.calls).toEqual([[id, id], [id, id], [id, id]]);
  });
  it('only an admin', async () => {
    const { actions } = await import('../../src/routes/admin/contact/+page.server');
    await expect((async () => actions.tell({ locals: staff('member'), request: post({ id }) } as never))()).rejects.toMatchObject({ status: 403 });
    expect(m.tellLost).not.toHaveBeenCalled();
  });
});

describe('a registration number that does not open', () => {
  it('cannot be verified, and the page says whose fault it is', async () => {
    const { actions } = await import('../../src/routes/verify/+page.server');
    const decide = () => actions.decide({ locals: staff('admin'), request: post({ accountId: id, decision: 'verified', note: 'n' }) } as never) as Promise<Out>;
    m.decide.mockResolvedValueOnce({ ok: false, reason: 'unreadable' }).mockResolvedValueOnce({ ok: false, reason: 'not_expert' }).mockResolvedValueOnce({ ok: true });
    expect(await decide()).toMatchObject({ status: 409, data: { message: expect.stringContaining('Not verified: his registration number cannot be opened') } });
    expect(await decide()).toMatchObject({ status: 400 });
    expect(await decide()).toEqual({ decided: 'verified' });
  });
});

describe('a grootman answers a goal that does not open: refused in words; any other fault is not hidden behind them', () => {
  it.each(['../../src/routes/grootman/[id]/+page.server.ts', '../../src/routes/grootman/[id]/cosign/[shareId]/+page.server.ts'])('%s', async (path) => {
    const { actions } = (await import(/* @vite-ignore */ path)) as { actions: Record<string, (e: unknown) => Promise<Out>> };
    for (const [name, fn] of [['cosign', m.cosign], ['tweak', m.tweak]] as const) {
      const act = () => actions[name]({ locals: staff('member'), params: { id, shareId: id }, request: post({ shareId: id, line: 'SYNTH' }) });
      fn.mockRejectedValueOnce(new NotReadable()); expect((await act()).status).toBeGreaterThanOrEqual(400);
      fn.mockRejectedValueOnce(new Error('down')); await expect(act()).rejects.toThrow('down');
    }
  });
});
