// The islanders. Each is a different thing you would find on a small island.
const eyes = (x1, x2, y) => [x1, x2].map(x => `<g class="eye"><circle cx="${x}" cy="${y}" r="5.2" fill="#fff"/><circle class="pupil" cx="${x}" cy="${y}" r="2.7" fill="#0d1420"/></g>`).join('');
const HELPERS = {
  clip: { name: 'Clipboard', color: '#7cc49a', art: // a stack of stones
    `<ellipse cx="24" cy="38" rx="18" ry="7.5" fill="#3f8a62"/><ellipse cx="24" cy="25.5" rx="15" ry="9.5" fill="#7cc49a"/><ellipse cx="25" cy="10.5" rx="8" ry="5" fill="#b9e3c9"/>${eyes(18.5, 29.5, 25)}` },
  notes: { name: 'Notes', color: '#ffc24b', art: // a sun sitting low
    `<g stroke="#e58f13" stroke-width="4" stroke-linecap="round"><path d="M24 4v5M7.5 11l3.6 3.6M40.500 11l-3.600 3.600M2.500 28h4.500M41 28h4.500"/></g><path d="M9 40a15 15 0 1 1 30 0z" fill="#ffc24b"/><path d="M4 41.500h40" stroke="#e58f13" stroke-width="4" stroke-linecap="round"/>${eyes(18, 30, 31)}` },
  send: { name: 'Phone', color: '#8ccbee', art: // a boat
    `<path d="M22 3v20H8z" fill="#e4f4fd"/><path d="M26 7v16h12z" fill="#b9dff4"/><path d="M3 26h42l-7 14a4 4 0 0 1-3.500 2H13.500A4 4 0 0 1 10 40z" fill="#8ccbee"/><path d="M8 36h32l-2 4a4 4 0 0 1-3.500 2H13.500A4 4 0 0 1 10 40z" fill="#3b8fc0"/>${eyes(18, 30, 31)}` },
  shelf: { name: 'Shelf', color: '#ff9a94', art: // a crab
    `<g fill="#d9564f"><path d="M3 9c0 7 3 10 8 11l2-5c-3 0-4-2-4-4l-2 2zM45 9c0 7-3 10-8 11l-2-5c3 0 4-2 4-4l2 2z"/></g><g stroke="#d9564f" stroke-width="3.500" stroke-linecap="round"><path d="M12 37l-5 6M19 40l-2 5M36 37l5 6M29 40l2 5"/></g><ellipse cx="24" cy="29" rx="17" ry="12.500" fill="#ff9a94"/>${eyes(18, 30, 26)}<path d="M20 34.500q4 3 8 0" fill="none" stroke="#0d1420" stroke-width="1.800" stroke-linecap="round"/>` },
  music: { name: 'Music', color: '#f5a3cf', art: // a whale, spouting
    `<path d="M22 12c0-5-6-6-7-2M22 12c0-5 6-6 7-2" fill="none" stroke="#fbd3e8" stroke-width="3.200" stroke-linecap="round"/><path d="M34 27c5 0 6-4 5-9 3 2 5 2 7 0 1 9-3 16-9 17z" fill="#c95a98"/><path d="M4 30a17 15 0 0 1 34-1c0 9-7 14-17 14S4 39 4 30z" fill="#f5a3cf"/><path d="M5 34c7 4 22 4 31 1-3 5-8 8-15 8S7 40 5 34z" fill="#fde3f1"/>${eyes(14, 26, 27)}` },
  today: { name: 'Today', color: '#b5d96b', art: // a palm tree
    `<path d="M21 20h7c-1 8 0 15 2 23H19c2-8 3-15 2-23z" fill="#a8703d"/><path d="M24 18C18 5 8 6 3 15c6-2 9-1 11 1-5 1-7 5-7 9 5-5 11-7 17-7zM24 18C30 5 40 6 45 15c-6-2-9-1-11 1 5 1 7 5 7 9-5-5-11-7-17-7z" fill="#7fb52e"/><circle cx="24" cy="21" r="10" fill="#b5d96b"/>${eyes(18.500, 29.500, 21)}` },
  timer: { name: 'Timer', color: '#63d2c6', art: // a turtle
    `<g fill="#2b9a8e"><ellipse cx="9" cy="39" rx="5" ry="4"/><ellipse cx="39" cy="39" rx="5" ry="4"/></g><path d="M5 37a19 21 0 0 1 38 0z" fill="#2b9a8e"/><path d="M17 17l7-4 7 4-2 6H19z" fill="#8fe6dc"/><path d="M10 27l6-5 2 5zM38 27l-6-5-2 5z" fill="#8fe6dc"/><ellipse cx="24" cy="34" rx="14" ry="10" fill="#63d2c6"/>${eyes(18, 30, 31)}` },
  shot: { name: 'Capture', color: '#9db4ff', art: // a jellyfish
    `<g fill="none" stroke="#6b84e0" stroke-width="3.400" stroke-linecap="round"><path d="M12 30c-3 4 2 7-1 13M20 32c-2 4 2 7 0 12M28 32c2 4-2 7 0 12M36 30c3 4-2 7 1 13"/></g><path d="M5 30C5 15 13 6 24 6s19 9 19 24c-3 3-6 3-9.500 0-3 3-6.500 3-9.500 0-3 3-6.500 3-9.500 0-3.500 3-6.500 3-9.500 0z" fill="#9db4ff"/><path d="M12 19c1-4 4-7 8-8" fill="none" stroke="#dfe6ff" stroke-width="3" stroke-linecap="round"/>${eyes(18, 30, 23)}` },
  msgs: { name: 'Messages', color: '#e9cf93', art: // a bottle with a letter in it
    `<path d="M19 2h10v6H19z" fill="#a8703d"/><path d="M19.500 7h9v8c6 2 9.500 6 9.500 12v11a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V27c0-6 3.500-10 9.500-12z" fill="#8fd0c0"/><rect x="14" y="20" width="20" height="19" rx="3" fill="#fff3d1"/><path d="M18 34.500h12" stroke="#c9a654" stroke-width="2.200" stroke-linecap="round"/>${eyes(19, 29, 27)}` },
  find: { name: 'Search', color: '#cfa8f5', art: // an octopus
    `<g fill="none" stroke="#8c57c4" stroke-width="5" stroke-linecap="round"><path d="M12 31c-1 6-5 6-8 4M17 34c0 5-3 8-7 8M31 34c0 5 3 8 7 8M36 31c1 6 5 6 8 4M24 34v9"/></g><path d="M8 22C8 11 15 4 24 4s16 7 16 18c0 9-7 14-16 14S8 31 8 22z" fill="#cfa8f5"/><circle cx="16" cy="11.500" r="2" fill="#ecdcfd"/><circle cx="21.500" cy="8.500" r="1.400" fill="#ecdcfd"/>${eyes(18, 30, 22)}` },
  pc: { name: navigator.platform.startsWith('Mac') ? 'Mac' : 'PC', color: '#ffb27d', art: // a lighthouse
    `<path d="M2 10l13 3v4L2 20zM46 10l-13 3v4l13 3z" fill="#ffe2a8"/><path d="M15 8l9-6 9 6z" fill="#d96a26"/><path d="M16 9h16v9H16z" fill="#ffe9c2"/><path d="M14 18h20l4 26H10z" fill="#ffb27d"/><path d="M11.500 35h25l1.200 8.500H10.300z" fill="#d96a26"/>${eyes(18.500, 29.500, 26)}` }
};
const figure = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${HELPERS[k].art}</svg>`;
