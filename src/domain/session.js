// 한 폰 세션 (F-04, F-09, F-10). 상태는 이 객체의 메서드로만 바뀐다.
import { ALL, SET_SIZE, packOf } from './questions.js';
import { drawSet } from './questionSet.js';
import { parseMbti } from './mbti.js';
import { buildResult } from './result.js';
import { isValidSet } from './scoring.js';
import { cleanNote } from './note.js';

const BY_ID = new Map(ALL.map((q) => [q.id, q]));
const MAX_NAME = 10;
const ok = (value) => ({ ok: true, value });
const fail = (code) => ({ ok: false, error: { code } });
const blank = () => Array(SET_SIZE).fill(null);
const person = (name, mbti = null) => ({ name, mbti, answers: blank(), notes: blank() });
const copy = (p) => ({ name: p.name, mbti: p.mbti, answers: [...p.answers], notes: [...(p.notes || blank())] });

function cleanName(raw, fallback) {
  const v = String(raw ?? '').trim();
  if (!v) return ok(fallback);
  return [...v].length > MAX_NAME ? fail('NAME_TOO_LONG') : ok(v);
}

export class Session {
  #set; #people; #state; #mode; #index = 0;

  constructor(setIds, people, state, mode = 'together') {
    this.#set = setIds;
    this.#people = people;
    this.#state = state;
    this.#mode = mode;
  }

  static create({ names = [], rng, exclude = [], pack = 'friend' }) {
    const na = cleanName(names[0], '나');
    const nb = cleanName(names[1], '너');
    if (!na.ok) return na;
    if (!nb.ok) return nb;
    const d = drawSet(rng, { exclude, pack });
    if (!d.ok) return d;
    const people = { a: person(na.value), b: person(nb.value) };
    return ok(new Session(d.value, people, 'mbtiA'));
  }

  // 링크 초대 (F-07): A 혼자 답하고 링크를 보낸다
  static createSolo({ name, rng, pack = 'friend' }) {
    const r = Session.create({ names: [name, ''], rng, pack });
    if (!r.ok) return r;
    const s = r.value;
    return ok(new Session(s.setIds, { a: person(s.names[0]), b: person('너') }, 'mbtiA', 'solo'));
  }

  // 링크를 받은 친구: A의 답은 그대로, B만 답한다
  static fromInvite(invite, friendName) {
    if (!invite || !isValidSet(invite.setIds) || !invite.a) return fail('INVALID_LINK');
    const n = cleanName(friendName, '너');
    if (!n.ok) return n;
    return ok(new Session([...invite.setIds], { a: copy(invite.a), b: person(n.value) }, 'mbtiB', 'link'));
  }

  get mode() { return this.#mode; }
  get pack() { return packOf(this.#set[0]); }
  get state() { return this.#state; }
  get index() { return this.#index; }
  get setIds() { return [...this.#set]; }
  get names() { return [this.#people.a.name, this.#people.b.name]; }
  get current() { return this.#state.endsWith('B') ? 'b' : 'a'; }
  answersOf(who) { return [...this.#people[who].answers]; }
  mbtiOf(who) { return this.#people[who].mbti; }
  answerAt(i) { return this.#people[this.current].answers[i]; }
  noteAt(i) { return this.#people[this.current].notes[i]; }
  currentQuestion() { return BY_ID.get(this.#set[this.#index]); }

  setMbti(input) {
    if (this.#state !== 'mbtiA' && this.#state !== 'mbtiB') return fail('WRONG_STATE');
    const m = parseMbti(input);
    if (!m.ok) return m;
    this.#people[this.current].mbti = m.value;
    this.#state = this.#state === 'mbtiA' ? 'answerA' : 'answerB';
    this.#index = 0;
    return ok(this.#state);
  }

  answer(choice, note) {
    if (this.#state !== 'answerA' && this.#state !== 'answerB') return fail('WRONG_STATE');
    if (choice !== 'A' && choice !== 'B' && choice !== 'O') return fail('INVALID_ANSWER');
    let text = null;
    if (choice === 'O') {
      const n = cleanNote(note);
      if (!n.ok) return n;
      text = n.value;
    }
    const p = this.#people[this.current];
    p.answers[this.#index] = choice;
    p.notes[this.#index] = text;
    this.#index += 1;
    if (this.#index === SET_SIZE) {
      if (this.#state === 'answerB') this.#state = 'result';
      else this.#state = this.#mode === 'solo' ? 'invite' : 'handoff';
    }
    return ok(this.#state);
  }

  back() {
    if (this.#state !== 'answerA' && this.#state !== 'answerB') return fail('WRONG_STATE');
    if (this.#index === 0) return fail('AT_START');
    this.#index -= 1;
    return ok(this.#index);
  }

  handoffDone() {
    if (this.#state !== 'handoff') return fail('WRONG_STATE');
    this.#state = 'mbtiB';
    return ok(this.#state);
  }

  inviteData() {
    if (this.#state !== 'invite') return fail('WRONG_STATE');
    return ok({ setIds: [...this.#set], a: copy(this.#people.a) });
  }

  resultData() {
    if (this.#state !== 'result') return fail('WRONG_STATE');
    return ok({ setIds: [...this.#set], a: copy(this.#people.a), b: copy(this.#people.b) });
  }

  result() {
    if (this.#state !== 'result') return fail('WRONG_STATE');
    return buildResult({ setIds: this.#set, a: this.#people.a, b: this.#people.b });
  }

  replayWithFriend(name) {
    if (this.#state !== 'result') return fail('WRONG_STATE');
    const n = cleanName(name, '너');
    if (!n.ok) return n;
    return ok(new Session([...this.#set], { a: copy(this.#people.a), b: person(n.value) }, 'handoff'));
  }

  newQuestions(rng) {
    if (this.#state !== 'result') return fail('WRONG_STATE');
    const d = drawSet(rng, { exclude: this.#set, pack: this.pack });
    if (!d.ok) return d;
    const keep = (p) => person(p.name, p.mbti);
    return ok(new Session(d.value, { a: keep(this.#people.a), b: keep(this.#people.b) }, 'answerA'));
  }
}
