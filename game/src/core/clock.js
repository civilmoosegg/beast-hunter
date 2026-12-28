// Game time. Everything that moves runs on this clock, so speed, slow motion and hit freezes work everywhere at once.
export class Clock {
  now = 0;
  speed = 1;          // the player's speed setting
  #slow = { scale: 1, left: 0 };
  #freeze = 0;
  #jobs = new Set();

  // Advances by real milliseconds and returns how much game time passed.
  tick(real) {
    let ms = real;
    if (this.#freeze > 0) { const f = Math.min(this.#freeze, ms); this.#freeze -= f; ms -= f; }
    let scale = this.speed;
    if (this.#slow.left > 0) { this.#slow.left -= real; scale *= this.#slow.scale; }
    const dt = ms * scale;
    this.now += dt;
    for (const j of [...this.#jobs]) {
      const k = Math.min(1, (this.now - j.start) / j.ms);
      j.step?.(k);
      if (k >= 1) { this.#jobs.delete(j); j.done(); }
    }
    return dt;
  }

  wait(ms) { return this.tween(ms); }
  // Calls step(0..1) every frame for ms of game time.
  tween(ms, step) {
    if (!(ms > 0)) { step?.(1); return Promise.resolve(); }
    return new Promise(done => this.#jobs.add({ start: this.now, ms, step, done }));
  }
  freeze(ms) { this.#freeze = Math.max(this.#freeze, ms); }
  slow(scale, ms) { this.#slow = { scale, left: ms }; }
  // Forgets everything in progress. Whoever was waiting never continues.
  reset() { this.#jobs.clear(); this.#freeze = 0; this.#slow.left = 0; }
}
