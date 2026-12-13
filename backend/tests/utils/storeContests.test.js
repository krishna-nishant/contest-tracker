const Contest = require('../../models/Contest');
const storeContests = require('../../utils/storeContests');

const base = {
  platform: 'Codeforces',
  start_time: new Date('2026-11-20T14:35:00Z'),
  duration: 120,
  url: 'https://codeforces.com/contest/2261',
  past: true,
};

describe('storeContests', () => {
  test('inserts new contests', async () => {
    await storeContests([{ ...base, title: 'Codeforces Round 1136 (Div. 2)' }]);
    expect(await Contest.countDocuments()).toBe(1);
  });

  test('updates a renamed contest in place instead of duplicating it', async () => {
    await Contest.create({ ...base, title: 'Codeforces Round (Div. 2)' });
    await storeContests([{ ...base, title: 'Codeforces Round 1136 (Div. 2)' }]);

    const docs = await Contest.find({ url: base.url });
    expect(docs).toHaveLength(1);
    expect(docs[0].title).toBe('Codeforces Round 1136 (Div. 2)');
  });

  test('removes existing duplicates and keeps the one with a solution link', async () => {
    await Contest.create({ ...base, title: 'Codeforces Round (Div. 2)' });
    await Contest.create({ ...base, title: 'Codeforces Round 1136 (Div. 2)', solution_link: 'https://www.youtube.com/watch?v=abc' });

    await storeContests([{ ...base, title: 'Codeforces Round 1136 (Div. 2)' }]);

    const docs = await Contest.find({ url: base.url });
    expect(docs).toHaveLength(1);
    expect(docs[0].solution_link).toBe('https://www.youtube.com/watch?v=abc');
  });
});
