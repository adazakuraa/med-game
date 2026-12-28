// レベルアップの報酬：称号とローテーション（研修先）
import { DISEASES } from './diseases/index.js';

export const TITLES = [
  [1, '研修医1年目'], [2, '研修医2年目'], [3, '専攻医1年目'], [4, '専攻医2年目'], [5, '専攻医3年目'],
  [6, '専門医'], [8, '指導医'], [10, '医長'], [13, '部長'], [16, '副院長'], [20, '院長'],
];
export function titleOf(lv) {
  let t = TITLES[0][1];
  for (const [l, name] of TITLES) if (lv >= l) t = name;
  return t;
}

const D = (...depts) => (d) => depts.includes(d.dept);
const severe = (d) => (d.sev?.p?.[2] ?? 0) >= 0.15 && d.untreatedFatal !== false;

// match: その研修先で出会う疾患 / sevBoost: 重症の出やすさ
// レベル1〜6は易しい順に1つずつ解禁する。どの疾患もこの6つのどれか1つに入り、数がほぼそろうようにまとめる
// レベル7は全科や、科をまたいで患者を集める研修先
export const ROTATIONS = [
  { id: 'senses', icon: '👁', name: '眼科・耳鼻科・皮膚科・歯科', minLv: 1, desc: '感覚器・皮膚・口の患者が中心。外来で多い病気を素早く見分けよう。',
    match: D('眼科', '耳鼻咽喉科', '皮膚科', '歯科口腔外科') },
  { id: 'ortho', icon: '🦴', name: '整形・形成・泌尿器・腎臓', minLv: 2, desc: '骨・関節のけがや痛みと、尿路・腎臓の患者が中心。',
    match: D('整形外科', '形成外科', '泌尿器科', '腎臓内科') },
  { id: 'obgyn', icon: '🤰', name: '産婦人科・脳神経・精神科', minLv: 3, desc: '産婦人科・乳腺、脳神経、精神科の患者が中心。',
    match: D('産婦人科', '乳腺外科', '脳神経内科', '脳神経外科', '精神科') },
  { id: 'gi', icon: '🔪', name: '消化器・外科・内分泌', minLv: 4, desc: 'お腹の病気と手術が必要な病気、内分泌・代謝の患者が中心。',
    match: D('消化器内科', '消化器外科', '外科', '内分泌代謝内科', '内分泌内科') },
  { id: 'cardio', icon: '🫀', name: '循環器・呼吸器・血液・膠原病', minLv: 5, desc: '心臓・血管・肺と、血液・膠原病の患者が中心。',
    match: D('循環器内科', '心臓血管外科', '呼吸器内科', '呼吸器外科', '血液内科', '膠原病内科') },
  { id: 'internal', icon: '🩺', name: '総合内科・感染症・救急', minLv: 6, desc: '原因の幅が広い内科の病気、感染症、救急の患者が中心。',
    match: D('内科', '感染症内科', '救急科') },
  { id: 'all', icon: '🏥', name: '総合（全科）', minLv: 7, desc: 'すべての科の患者がやってくる。全部の研修先を回ったあとの総仕上げ。' },
  { id: 'er', icon: '🚑', name: '救命救急', minLv: 7, desc: '命に関わる重症の患者が多い。時間との勝負。', match: severe, sevBoost: 3 },
  { id: 'geri', icon: '👴', name: '高齢者医療', minLv: 7, desc: '高齢者に多い病気が中心。多病・多剤・非典型的な症状に注意。', match: (d) => d.demo?.ageMode === 'old' },
];
export const ROTATION_BY_ID = Object.fromEntries(ROTATIONS.map((r) => [r.id, r]));
for (const r of ROTATIONS) r.count = r.match ? DISEASES.filter(r.match).length : DISEASES.length;

/** 選択中の研修先。まだ解禁されていなければ最初の研修先にする */
export function rotationFor(id, lv) {
  const r = ROTATION_BY_ID[id];
  return r && r.minLv <= lv ? r : ROTATIONS[0];
}

/** レベル a → b に上がったときに解禁されたもの */
export function unlocksBetween(a, b) {
  const out = [];
  for (let lv = a + 1; lv <= b; lv++) {
    const t = TITLES.find(([l]) => l === lv);
    if (t) out.push({ icon: '🎓', text: `称号「${t[1]}」` });
    for (const r of ROTATIONS) if (r.minLv === lv) out.push({ icon: r.icon, text: `ローテーション「${r.name}」（${r.count}疾患）` });
    const n = DISEASES.filter((d) => d.minLevel === lv).length;
    if (n) out.push({ icon: '🆕', text: `新しい疾患 ${n}種類が出現するように` });
    if (lv === 3) out.push({ icon: '⚠', text: '重症の患者が来るように' });
  }
  return out;
}

/** 次に解禁されるもの（タイトル画面の「次のごほうび」） */
export function nextUnlock(lv) {
  for (let l = lv + 1; l <= lv + 20; l++) {
    const u = unlocksBetween(l - 1, l);
    if (u.length) return { lv: l, items: u };
  }
  return null;
}
