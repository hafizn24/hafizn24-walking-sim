// The three optional mini games.
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Each game returns a cleanup function; `done(message)` shows the replay button.
const GAMES = [
  {
    desc: 'Tap 5 falling fruits before 3 reach the ground.',
    start(stage, done) {
      const info = el('p', 'game-info');
      const area = el('div', 'play-area');
      stage.append(info, area);
      let caught = 0, missed = 0, time = 15, frame = 0, spawnIn = 0, clock = 0, last = performance.now(), over = false;
      const fruits = new Set();
      const show = () => { info.textContent = `Caught ${caught} of 5. Missed ${missed} of 3. ${Math.ceil(time)}s left.`; };
      const end = (message) => { over = true; done(message); };
      function tick(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time -= dt;
        spawnIn -= dt;
        clock += dt;
        if (spawnIn <= 0) {
          spawnIn = 0.9;
          const node = el('button', 'fruit', '🍎');
          node.type = 'button';
          node.setAttribute('aria-label', 'Catch fruit');
          node.style.left = `${5 + Math.random() * 82}%`;
          const fruit = { node, y: -40, speed: area.clientHeight / (2.4 + Math.random() * 1.6) };
          node.addEventListener('pointerdown', () => {
            if (over) return;
            caught++;
            fruits.delete(fruit);
            node.remove();
            show();
            if (caught >= 5) end('You caught 5 fruits.');
          });
          fruits.add(fruit);
          area.append(node);
        }
        for (const fruit of fruits) {
          fruit.y += fruit.speed * dt;
          fruit.node.style.transform = `translateY(${fruit.y}px)`;
          if (fruit.y > area.clientHeight - 16) {
            missed++;
            fruits.delete(fruit);
            fruit.node.remove();
          }
        }
        show();
        if (!over && missed >= 3) end('Three fruits got away. Have another go?');
        else if (!over && time <= 0) end('Time is up. Have another go?');
        if (!over) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
      return () => { over = true; cancelAnimationFrame(frame); };
    },
  },
  {
    desc: 'Find all four pairs within 12 moves.',
    start(stage, done) {
      const info = el('p', 'game-info', 'Moves: 0 of 12');
      const grid = el('div', 'card-grid');
      stage.append(info, grid);
      let open = [], matched = 0, moves = 0, over = false, timer = 0;
      for (const symbol of shuffle(['🌸', '🌸', '🍂', '🍂', '🐦', '🐦', '🌙', '🌙'])) {
        const card = el('button', 'card');
        card.type = 'button';
        card.setAttribute('aria-label', 'Hidden card');
        card.addEventListener('click', () => {
          if (over || open.length === 2 || card.classList.contains('matched') || open.some((o) => o.card === card)) return;
          card.textContent = symbol;
          card.setAttribute('aria-label', symbol);
          open.push({ card, symbol });
          if (open.length < 2) return;
          info.textContent = `Moves: ${++moves} of 12`;
          timer = setTimeout(() => {
            const [a, b] = open;
            if (a.symbol === b.symbol) {
              a.card.classList.add('matched');
              b.card.classList.add('matched');
              matched += 2;
            } else {
              a.card.textContent = b.card.textContent = '';
            }
            open = [];
            if (matched === 8 || moves >= 12) {
              over = true;
              done(matched === 8 ? 'All pairs found.' : 'No moves left. Have another go?');
            }
          }, 600);
        });
        grid.append(card);
      }
      return () => { over = true; clearTimeout(timer); };
    },
  },
  {
    desc: 'How many birds are in the sky?',
    start(stage, done) {
      const area = el('div', 'play-area sky');
      const count = 3 + Math.floor(Math.random() * 6);
      // One bird per grid cell, so none can hide behind another.
      const cells = shuffle([...Array(18).keys()]).slice(0, count);
      for (const cell of cells) {
        const bird = el('span', 'bird', '🐦');
        bird.style.left = `${(cell % 6) * 16 + 3 + Math.random() * 5}%`;
        bird.style.top = `${Math.floor(cell / 6) * 30 + 6 + Math.random() * 8}%`;
        area.append(bird);
      }
      const answers = el('div', 'answers');
      for (let n = 3; n <= 8; n++) {
        const button = el('button', 'answer', n);
        button.type = 'button';
        button.addEventListener('click', () => {
          answers.querySelectorAll('button').forEach((b) => (b.disabled = true));
          done(n === count ? `Yes, there are ${count}.` : `There are ${count}.`);
        });
        answers.append(button);
      }
      stage.append(area, answers);
      return () => {};
    },
  },
];

export function createMiniGames({ overlay, onClose }) {
  const $ = (id) => overlay.querySelector(id);
  const stage = $('#miniStage'), message = $('#miniMsg'), again = $('#miniAgain');
  let cleanup = null, current = null;

  function open(station) {
    cleanup?.();
    current = station;
    const game = GAMES[station.game];
    $('#miniTitle').textContent = station.name;
    $('#miniDesc').textContent = game.desc;
    stage.replaceChildren();
    message.textContent = '';
    again.hidden = true;
    overlay.hidden = false;
    cleanup = game.start(stage, (text) => { message.textContent = text; again.hidden = false; });
    $('#miniClose').focus();
  }
  function close() {
    cleanup?.();
    cleanup = null;
    overlay.hidden = true;
    stage.replaceChildren();
    onClose();
  }
  again.addEventListener('click', () => open(current));
  $('#miniClose').addEventListener('click', close);
  return { open, close };
}
