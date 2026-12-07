function createTimers() {
  const timers = [];
  let now = 0;
  return {
    timers,
    setTimeout(fn, ms) {
      timers.push({ fn, ms, due: now + ms, active: true });
      return timers.length;
    },
    clearTimeout(id) {
      if (timers[id - 1]) timers[id - 1].active = false;
    },
    advance(ms) {
      const target = now + ms;
      let next;
      while ((next = timers.filter(timer => timer.active && timer.due <= target).sort((a, b) => a.due - b.due)[0])) {
        now = next.due;
        next.active = false;
        next.fn();
      }
      now = target;
    },
  };
}

module.exports = { createTimers };
