import type {
  BlessingTone,
  MusicTrackId,
  OccasionId,
  ParticleMode,
  RecipientType,
  TimeLockId,
} from '../types/studio';
import { pickCuratedBlessing, VOUCHER_PRESETS } from './blessings';

export interface OccasionTimeLockOption {
  id: TimeLockId;
  label: string;
  targetIso?: string;
}

export interface OccasionPack {
  id: OccasionId;
  shortName: string;
  name: string;
  brandSubtitle: string;
  coverStamp: string;
  coverKeepsake: string;
  dateBadge: string;
  upperTitle: string;
  upperSubtitle: string;
  postmarkTop: string;
  postmarkBottom: string;
  unboxTopStamp: string;
  unboxHeadingSelf: string;
  unboxWipeHint: string;
  unboxQuickClear: string;
  unboxQuickClearStarted: string;
  unboxLetterNoun: string;
  particleMode: ParticleMode;
  defaultPresetId: string;
  defaultMusicTrack: MusicTrackId;
  timeLocks: OccasionTimeLockOption[];
  voucherPresets: Array<{ title: string; detail: string }>;
}

const NEWYEAR_BLESSINGS: Record<RecipientType, Record<BlessingTone, string[]>> = {
  lover: {
    warm: [
      '2027 羊年第一缕灯火和烟花，都想牵着你的手一起看。新年快乐，愿我们三阳开泰、喜气洋洋，继续好好相爱。',
      '丁未羊年的日历翻开第一页，写满的依然是你的名字。愿新岁温暖顺遂，四季三餐都有你在身旁。',
    ],
    funny: [
      '2027 羊年 KPI 只有一个：继续宠我、陪我吃漂亮饭，祝我们双双得意洋洋，不许偷偷先暴富不带我！',
      '羊年钟声一响，旧的不开心全部清零，只保留你这只小懒羊继续陪我过好每一天！',
    ],
    poetic: [
      '旧岁灯火未阑，丁未吉羊已至。愿 2027 漫长灿烂，山河远阔，而你永远是我最想奔赴的人间烟火。',
      '红梅映雪，三阳开泰。愿往后岁岁年年，清风明月与万家灯火，皆与你并肩。',
    ],
    short: [
      '2027 羊年大吉，依然与你共赴岁岁年年。',
      '喜气洋洋，我的 2027 第一份偏爱。',
    ],
  },
  friend: {
    warm: [
      '感谢你陪我走过那么多高光和碎碎念！2027 丁未羊年祝我们喜气洋洋、钱包鼓鼓、烦恼清空，随时约饭！',
      '2027 羊年新年快乐！愿新的一年三阳开泰、吉星高照，所有奔赴都有回响，所有熬夜都换成好消息。',
    ],
    funny: [
      '2027 羊年暴富申请已提交！祝我最酷的朋友顺风顺水顺财神，扬眉吐气、得意洋洋，发财请我喝奶茶！',
      '新岁开启啦，所有倒霉到此为止，2027 羊年轮到咱们吉羊开运、一路开挂！',
    ],
    poetic: [
      '烟火向星辰，吉羊启新程。愿 2027 的山海与风月，都温柔偏向你。',
      '梅香入岁，三阳开泰。祝你 2027 眼里有光、脚下有风、心怀热望。',
    ],
    short: [
      '2027 羊年万事胜意，我们顶峰相见！',
      '吉羊报喜，愿你自由热烈、平安喜乐。',
    ],
  },
  family: {
    warm: [
      '2027 羊年到了，最朴素的愿望就是全家平平安安、吃嘛嘛香、喜气洋洋！少操心多开心，新年快乐！',
      '不管走多远，家里永远是我最安心的归处。祝家人 2027 丁未羊年三阳开泰、健康顺遂、喜乐常伴。',
    ],
    funny: [
      '2027 羊年福气快递已送达：请签收一整年的健康平安 + 双倍好胃口 + 满屋笑声！',
      '祝咱们家 2027 喜气洋洋、烦恼清零，天天都有热乎饭菜和好心情！',
    ],
    poetic: [
      '岁序更替，吉羊呈祥。愿家人四时安康、灯火可亲、岁岁无忧。',
      '红梅报春，三阳开泰。祝新的一年风调雨顺，家里永远暖意融融。',
    ],
    short: [
      '家人安康，便是 2027 羊年最好的开篇。',
      '丁未吉羊，阖家欢喜安乐。',
    ],
  },
  colleague: {
    warm: [
      '感谢一路并肩协作！祝 2027 羊年工作顺心、灵感爆棚、扬眉吐气，加薪不加班，每天都有小确幸！',
      '告别忙碌的旧岁，2027 丁未羊年祝你三阳开泰、每份努力都发光、每次上场都稳赢！',
    ],
    funny: [
      '2027 羊年许愿：需求一遍过、Bug 自动退散、年终奖直接翻倍，天天得意洋洋！',
      '过年啦！特批假期大脑关机，2027 祝你吉羊开运、暴富加薪两不误！',
    ],
    poetic: [
      '岁末收官，吉羊启幕。愿 2027 长风破浪，亦不负人间清欢。',
      '祝丁未羊年诸事顺遂，所得皆所愿，所行皆坦途。',
    ],
    short: [
      '感谢同行，祝 2027 羊年大展宏图！',
      '三阳开泰，顺遂无忧。',
    ],
  },
  self: {
    warm: [
      '谢谢一直没轻易认输的自己！2027 羊年不必急着证明什么，照顾好心情和身体，继续松弛又热烈地生活。',
      '致 2027 的自己：更爱自己一点，吃想吃的饭、见想见的人，新岁喜气洋洋、自在发光。',
    ],
    funny: [
      '2027 羊年人生新版本上线！已自动卸载焦虑与内耗，加载得意洋洋与暴富补丁！',
      '新年快乐！今年 KPI 只有一条：吃好睡好不被扫兴，做最快乐的小羊！',
    ],
    poetic: [
      '凡是过往，皆为序章。愿 2027 吉羊伴岁，心底有风也有光，永远轻盈自由。',
      '新岁将至，红梅初绽。愿山高水长，我仍保有奔赴热爱的赤诚。',
    ],
    short: [
      '2027 羊年，永远自由、自洽、发光。',
      '三阳开泰，先爱自己，再爱世界。',
    ],
  },
};

const BIRTHDAY_BLESSINGS: Record<RecipientType, Record<BlessingTone, string[]>> = {
  lover: {
    warm: [
      '今天是世界为你亮灯的日子，生日快乐！谢谢你的出现让我的生活温柔了这么多，往后的每个生日我都想在你身边。',
      '愿你新的一岁被偏爱包围、不必懂事、永远有我做你的底气。生日快乐，我的心上人！',
    ],
    funny: [
      '生日快乐呀寿星！今天特批你拥有全宇宙最高优先权，想吃什么买什么，本帅/本仙全程买单！',
      '又长了一岁，但你在我眼里永远是最可爱的小朋友。蜡烛吹完记得第一个抱我！',
    ],
    poetic: [
      '星辰为烛，岁月为礼。愿你新的一岁无忧无怖，所爱皆如愿，所念皆在身旁。',
      '感谢时光把你带到这人间，也带到我身边。生日快乐，愿你一生明亮温柔。',
    ],
    short: [
      '生日快乐，我最珍贵的心头好。',
      '新的一岁，继续被爱与偏心包围。',
    ],
  },
  friend: {
    warm: [
      '生日快乐！感谢有你这样的宝藏朋友一直在身边撑腰，新的一岁要继续健康快乐、发财自由，蛋糕和好运都分你最大块！',
      '祝你新的一岁不必迎合谁，永远按自己的节奏闪闪发光。今晚怎么庆祝，随时叫我！',
    ],
    funny: [
      '叮咚！你的好友送来“永远年轻 + 吃不胖 + 暴富”生日三件套，请吹蜡烛前先笑一个！',
      '生日快乐！祝你新的一岁发量浓密、睡眠充足、存款多到数不清！',
    ],
    poetic: [
      '愿你行过万水千山，眼中依然有少年清澈的光。生日快乐，愿岁月待你温柔如初。',
      '一岁一礼，一寸欢喜。祝你此生尽兴，赤诚善良，永远有热爱可奔赴。',
    ],
    short: [
      '生日快乐！愿你永远自由、快乐、有钱花。',
      '新的一岁，万事胜意，开心最大！',
    ],
  },
  family: {
    warm: [
      '生日快乐！愿你新的一岁身体硬朗、睡得香甜、天天都有好胃口，家里永远热闹暖和！',
      '感谢你一直以来的疼爱与付出，今天好好享福吃大餐，祝岁岁平安顺遂！',
    ],
    funny: [
      '今天家里最大！生日快乐，烦恼全部丢掉，只管开心切蛋糕！',
      '祝寿星吃嘛嘛香、笑口常开，新的一岁幸福指数直接拉满！',
    ],
    poetic: [
      '生辰喜乐，安康常伴。愿流年安稳，家人闲坐，灯火可亲。',
      '一岁一景，岁岁顺遂。愿温柔与健康永远伴你左右。',
    ],
    short: [
      '生辰快乐，平安健康就是最大的福气。',
      '祝新的一岁顺心欢喜、笑口常开。',
    ],
  },
  colleague: {
    warm: [
      '生日快乐！工作再忙今天也要好好庆祝，祝新的一岁灵感爆棚、事事顺遂、升职加薪好运不断！',
      '很开心能一起共事！祝你新的一岁生活明朗、每天都有小惊喜！',
    ],
    funny: [
      '生日快乐！今天特批不看群消息、早早下班去吃大餐，祝新的一岁好运拿到手软！',
      '祝你新的一岁需求少改三遍、效率翻倍、奶茶蛋糕随时有！',
    ],
    poetic: [
      '祝生辰喜乐，眼有星光，新岁诸事顺遂、所得皆所期。',
      '愿新的一岁既有逐梦的锋芒，也有享受生活微风的从容。',
    ],
    short: [
      '生日快乐！祝新岁顺心顺意、步步高升。',
      '生辰大吉，万事顺遂！',
    ],
  },
  self: {
    warm: [
      '亲爱的自己，生日快乐！谢谢你又认真陪自己走过了一年，新的一岁少一点自我苛责，多去吃好吃的、去见喜欢的世界。',
      '今天没有任何人比自己更重要。祝自己生日快乐，健康、自由、永远忠于本心。',
    ],
    funny: [
      '本寿星今天最大！必须安排喜欢的小蛋糕和礼物，新的一岁主打一个心情好、赚钱多！',
      '升级成功！恭喜解锁人生全新一岁，祝自己越活越飒、越来越可爱！',
    ],
    poetic: [
      '致自己：生辰快乐。愿此后岁月依然保持热爱与松弛，永远向着光生长。',
      '愿新的一岁心里有花园，眼底有风景，不被匆忙定义，自有芬芳。',
    ],
    short: [
      '祝自己生日快乐，永远热烈且自由。',
      '一岁一礼，好好爱自己。',
    ],
  },
};

export const OCCASION_PACKS: Record<OccasionId, OccasionPack> = {
  christmas: {
    id: 'christmas',
    shortName: '圣诞',
    name: '圣诞礼盒',
    brandSubtitle: '圣诞周边工坊',
    coverStamp: 'MERRY CHRISTMAS · 2026',
    coverKeepsake: 'Winter Keepsake',
    dateBadge: '2026.12.25',
    upperTitle: '冬日来信 · 见字如面',
    upperSubtitle: 'Warm wishes for a magical winter',
    postmarkTop: 'NOEL',
    postmarkBottom: '12.25',
    unboxTopStamp: 'Merry Christmas · 2026',
    unboxHeadingSelf: '你收到一封圣诞冬日来信',
    unboxWipeHint: '用指尖轻轻擦开窗上的雾',
    unboxQuickClear: '或轻点直接吹散窗雾',
    unboxQuickClearStarted: '轻点直接吹散窗雾',
    unboxLetterNoun: '圣诞冬日来信',
    particleMode: 'snow',
    defaultPresetId: 'snowy-village-globe',
    defaultMusicTrack: 'wish',
    timeLocks: [
      { id: 'none', label: '立即开启' },
      { id: 'eve', label: '平安夜 20:00', targetIso: '2026-12-24T20:00:00+08:00' },
      { id: 'christmas', label: '圣诞夜 00:00', targetIso: '2026-12-25T00:00:00+08:00' },
    ],
    voucherPresets: VOUCHER_PRESETS,
  },
  newyear: {
    id: 'newyear',
    shortName: '羊年',
    name: '2027 羊年礼盒',
    brandSubtitle: '2027 羊年礼盒',
    coverStamp: 'YEAR OF THE SHEEP · 2027',
    coverKeepsake: '2027 Auspicious Sheep',
    dateBadge: '2027 · 丁未',
    upperTitle: '丙午辞岁 · 丁未吉羊',
    upperSubtitle: 'Auspicious wishes for the Year of the Sheep',
    postmarkTop: '吉羊',
    postmarkBottom: '2027',
    unboxTopStamp: 'Year of the Sheep · 2027',
    unboxHeadingSelf: '你收到一份 2027 羊年新年礼盒',
    unboxWipeHint: '用指尖轻轻擦亮红金花灯窗',
    unboxQuickClear: '或轻点直接点亮新年灯火',
    unboxQuickClearStarted: '轻点直接点亮新年灯火',
    unboxLetterNoun: '2027 羊年新年来信',
    particleMode: 'spark',
    defaultPresetId: 'newyear-sheep-lantern',
    defaultMusicTrack: 'spring',
    timeLocks: [
      { id: 'none', label: '立即开启' },
      { id: 'eve', label: '除夕夜 23:59', targetIso: '2027-02-05T23:59:00+08:00' },
      { id: 'christmas', label: '大年初一 00:00', targetIso: '2027-02-06T00:00:00+08:00' },
    ],
    voucherPresets: [
      { title: '羊年第一顿大餐券', detail: '2027 新年第一顿漂亮饭/火锅我请客，喜气洋洋！' },
      { title: '吉羊开运奶茶券', detail: '2027 羊年的第一杯热奶茶，随时找我凭券兑换' },
      { title: '三阳开泰心愿券', detail: '写下一个 2027 新年心愿，我陪你一起实现' },
      { title: '羊年新年礼线索', detail: '挑好的新年伴手礼已备妥，见面亲手交给你' },
    ],
  },
  birthday: {
    id: 'birthday',
    shortName: '生日',
    name: '生日惊喜礼盒',
    brandSubtitle: '生日限定礼盒',
    coverStamp: 'HAPPY BIRTHDAY · WISH',
    coverKeepsake: 'Birthday Keepsake',
    dateBadge: 'SPECIAL DAY',
    upperTitle: '生辰喜乐 · 万事胜意',
    upperSubtitle: 'Wishing you the brightest year ahead',
    postmarkTop: 'WISH',
    postmarkBottom: 'BDAY',
    unboxTopStamp: 'Happy Birthday · Special Day',
    unboxHeadingSelf: '你收到一份生日惊喜礼盒',
    unboxWipeHint: '用指尖轻轻擦开生日烛光幕',
    unboxQuickClear: '或轻点直接点亮生日烛光',
    unboxQuickClearStarted: '轻点直接点亮生日烛光',
    unboxLetterNoun: '生日惊喜来信',
    particleMode: 'confetti',
    defaultPresetId: 'birthday-candle-cake',
    defaultMusicTrack: 'birthday',
    timeLocks: [{ id: 'none', label: '立即开启' }],
    voucherPresets: [
      { title: '今天你最大免单券', detail: '寿星最大！今晚吃喝玩乐全由我安排买单' },
      { title: '专属生日许愿券', detail: '除暴富外，一个合理心愿随时找我兑现' },
      { title: '加倍快乐甜品券', detail: '你最喜欢的生日蛋糕/奶茶随时凭券领取' },
      { title: '神秘生辰礼物线索', detail: '准备好的生日小礼物正在向你奔赴而来' },
    ],
  },
};

export const OCCASION_LIST: OccasionPack[] = [
  OCCASION_PACKS.christmas,
  OCCASION_PACKS.newyear,
  OCCASION_PACKS.birthday,
];

export function isValidOccasionId(id: string | null | undefined): id is OccasionId {
  return id === 'christmas' || id === 'newyear' || id === 'birthday';
}

export function getOccasionPack(id?: string | null): OccasionPack {
  if (isValidOccasionId(id)) return OCCASION_PACKS[id];
  return OCCASION_PACKS.christmas;
}

export function resolveOccasionFromQuery(
  search: string,
  fallback: OccasionId = 'christmas'
): { occasionId: OccasionId; explicit: boolean } {
  try {
    const val = new URLSearchParams(search).get('occasion');
    if (isValidOccasionId(val)) {
      return { occasionId: val, explicit: true };
    }
  } catch {
    // Ignore malformed search query
  }
  return { occasionId: fallback, explicit: false };
}

export function pickOccasionBlessing(
  occasionId: OccasionId,
  recipientType: RecipientType,
  tone: BlessingTone,
  toName: string,
  excludeText?: string
): string {
  if (occasionId === 'christmas') {
    return pickCuratedBlessing(recipientType, tone, toName, excludeText);
  }
  const lib = occasionId === 'newyear' ? NEWYEAR_BLESSINGS : BIRTHDAY_BLESSINGS;
  const pool = lib[recipientType]?.[tone] ?? lib.friend.warm;
  const candidates = pool.filter((item) => item !== excludeText);
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)];
}

export const ALL_OCCASION_PRESET_BLESSINGS: string[] = [
  ...Object.values(NEWYEAR_BLESSINGS).flatMap((byTone) => Object.values(byTone).flat()),
  ...Object.values(BIRTHDAY_BLESSINGS).flatMap((byTone) => Object.values(byTone).flat()),
];

export const ALL_OCCASION_VOUCHER_DETAILS: string[] = OCCASION_LIST.flatMap((pack) =>
  pack.voucherPresets.map((v) => v.title)
);

export function getOccasionTimeLockTargetMs(
  occasionId: OccasionId,
  lock: TimeLockId
): number | null {
  const opt = getOccasionPack(occasionId).timeLocks.find((item) => item.id === lock);
  if (!opt?.targetIso) return null;
  const ts = new Date(opt.targetIso).getTime();
  return Number.isFinite(ts) ? ts : null;
}

export function getOccasionTimeLockLabel(occasionId: OccasionId, lock: TimeLockId): string {
  const opt = getOccasionPack(occasionId).timeLocks.find((item) => item.id === lock);
  return opt ? `${opt.label}开启` : '即将开启';
}
