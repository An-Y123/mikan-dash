/* 橘猫快跑 · 键盘与触屏输入 */
(function () {
  'use strict';

  const M = window.Mikan;

  const KEYMAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    KeyK: 'jump',
  };

  class Input {
    constructor() {
      this.down = new Set();
      this.pressed = new Set();
      this.virtual = new Set();

      window.addEventListener('keydown', (e) => {
        const action = KEYMAP[e.code];
        if (!action) return;
        e.preventDefault();
        if (!e.repeat && !this.down.has(action)) this.pressed.add(action);
        this.down.add(action);
      });

      window.addEventListener('keyup', (e) => {
        const action = KEYMAP[e.code];
        if (!action) return;
        this.down.delete(action);
      });

      window.addEventListener('blur', () => this.clear());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.clear();
      });
    }

    isDown(action) {
      return this.down.has(action) || this.virtual.has(action);
    }

    wasPressed(action) {
      return this.pressed.has(action);
    }

    // 一次按键只消费一次，避免固定步长内重复触发跳跃
    consume(action) {
      if (this.pressed.has(action)) {
        this.pressed.delete(action);
        return true;
      }
      return false;
    }

    setVirtual(action, isDown) {
      if (isDown) {
        if (!this.virtual.has(action)) this.pressed.add(action);
        this.virtual.add(action);
      } else {
        this.virtual.delete(action);
      }
    }

    endFrame() {
      this.pressed.clear();
    }

    clear() {
      this.down.clear();
      this.pressed.clear();
      this.virtual.clear();
    }
  }

  Mikan.Input = Input;
})();
