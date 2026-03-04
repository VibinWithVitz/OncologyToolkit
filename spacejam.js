// ============================================================
// ONCOLOGY TOOLKIT — SPACE JAM 1996 EXPERIENCE
// Welcome to the Best Medical Website on the World Wide Web!
// Optimized for Netscape Navigator 4.0 at 800x600 resolution
// ============================================================
(function () {
  'use strict';

  // ──────────────────────────────────────────────
  // STARFIELD
  // ──────────────────────────────────────────────
  function initStarfield() {
    var canvas = document.createElement('canvas');
    canvas.id = 'starfield-canvas';
    canvas.style.cssText =
      'position:fixed;top:0;left:0;width:100%;height:100%;z-index:-1;pointer-events:none;';
    document.body.insertBefore(canvas, document.body.firstChild);

    var ctx = canvas.getContext('2d');
    var stars = [];
    var NUM_STARS = 220;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    for (var i = 0; i < NUM_STARS; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.8 + 0.3,
        op: Math.random(),
        speed: Math.random() * 0.015 + 0.003,
        dir: Math.random() > 0.5 ? 1 : -1,
      });
    }

    function drawFrame() {
      // Deep space bg
      var bg = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, 0,
        canvas.width / 2, canvas.height / 2,
        Math.max(canvas.width, canvas.height) * 0.9
      );
      bg.addColorStop(0, '#00003a');
      bg.addColorStop(0.6, '#000020');
      bg.addColorStop(1, '#000000');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      stars.forEach(function (s) {
        s.op += s.speed * s.dir;
        if (s.op >= 1) { s.op = 1; s.dir = -1; }
        if (s.op <= 0.05) { s.op = 0.05; s.dir = 1; }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,' + s.op + ')';
        ctx.fill();
      });

      requestAnimationFrame(drawFrame);
    }
    drawFrame();
  }

  // ──────────────────────────────────────────────
  // MIDI MUSIC  (Web Audio API synthesizer)
  // Melody: Space Jam-inspired D-major groove, 100 BPM
  // ──────────────────────────────────────────────
  var audioCtx = null;
  var masterGain = null;
  var isPlaying = false;
  var loopTimer = null;
  var activeNodes = [];

  var BPM = 100;
  var B = 60 / BPM; // seconds per beat

  // [freq_hz, duration_beats]  (0 = rest)
  var MELODY = [
    // Bar 1
    [587.33, 0.5], [587.33, 0.5], [739.99, 1.0],
    [587.33, 0.5], [880.00, 0.5], [739.99, 1.0],
    // Bar 2
    [554.37, 0.5], [587.33, 1.0], [739.99, 0.5],
    [587.33, 0.5], [784.00, 0.5], [739.99, 1.0],
    // Bar 3
    [739.99, 0.5], [739.99, 0.5], [880.00, 1.0],
    [739.99, 0.5], [880.00, 0.5], [784.00, 1.0],
    // Bar 4
    [784.00, 0.5], [739.99, 1.0], [659.25, 0.5],
    [587.33, 1.0], [739.99, 1.0],
  ];

  var BASS = [
    // Bar 1
    [146.83, 1.0], [146.83, 0.5], [0, 0.5],
    [185.00, 1.0], [0,      0.5], [146.83, 0.5],
    // Bar 2
    [220.00, 1.0], [220.00, 0.5], [0, 0.5],
    [196.00, 1.0], [0,      0.5], [220.00, 0.5],
    // Bar 3
    [146.83, 1.0], [146.83, 0.5], [0, 0.5],
    [185.00, 1.0], [0,      0.5], [146.83, 0.5],
    // Bar 4
    [220.00, 1.0], [220.00, 0.5], [0, 0.5],
    [196.00, 1.0], [0,      0.5], [220.00, 0.5],
  ];

  function getCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.28;
      masterGain.connect(audioCtx.destination);
    }
    return audioCtx;
  }

  function scheduleNote(freq, t, dur, type, vol) {
    if (!freq || freq === 0) return;
    var ctx = getCtx();
    var osc = ctx.createOscillator();
    var gn  = ctx.createGain();
    var flt = ctx.createBiquadFilter();

    osc.type = type || 'square';
    osc.frequency.value = freq;
    flt.type = 'lowpass';
    flt.frequency.value = type === 'sawtooth' ? 700 : 1400;
    flt.Q.value = 0.8;

    osc.connect(flt);
    flt.connect(gn);
    gn.connect(masterGain);

    var durSec = dur * B;
    gn.gain.setValueAtTime(0, t);
    gn.gain.linearRampToValueAtTime(vol || 0.15, t + 0.015);
    gn.gain.exponentialRampToValueAtTime(0.001, t + durSec * 0.82);

    osc.start(t);
    osc.stop(t + durSec + 0.05);
    activeNodes.push(osc);
  }

  function totalBeats(seq) {
    return seq.reduce(function (s, n) { return s + n[1]; }, 0);
  }

  function playSequence(seq, startTime, type, vol) {
    var t = startTime;
    seq.forEach(function (note) {
      scheduleNote(note[0], t, note[1], type, vol);
      t += note[1] * B;
    });
  }

  function playLoop() {
    var ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    isPlaying = true;
    setStatus('NOW PLAYING...');

    var start = ctx.currentTime + 0.05;
    playSequence(MELODY, start, 'square', 0.13);
    playSequence(BASS,   start, 'sawtooth', 0.09);

    var loopDur = totalBeats(MELODY) * B;
    loopTimer = setTimeout(function () {
      if (isPlaying) {
        activeNodes = [];
        playLoop();
      }
    }, (loopDur + 0.3) * 1000);
  }

  function stopLoop() {
    isPlaying = false;
    clearTimeout(loopTimer);
    activeNodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
    activeNodes = [];
    setStatus('STOPPED');
  }

  function setStatus(txt) {
    var el = document.getElementById('sj-midi-status');
    if (el) el.textContent = txt;
  }

  function togglePlay() {
    if (isPlaying) {
      stopLoop();
      var btn = document.getElementById('sj-midi-btn');
      if (btn) btn.textContent = '\u25BA PLAY';
    } else {
      playLoop();
      var btn = document.getElementById('sj-midi-btn');
      if (btn) btn.textContent = '\u25A0 STOP';
    }
  }
  window.sjTogglePlay = togglePlay;

  // ──────────────────────────────────────────────
  // INJECT MIDI PLAYER WIDGET
  // ──────────────────────────────────────────────
  function injectMidiWidget() {
    var w = document.createElement('div');
    w.className = 'sj-midi-widget';
    w.innerHTML =
      '<div class="sj-midi-title">\u266b NOW PLAYING \u266b</div>' +
      '<div class="sj-midi-file">ONCOLOGY_JAM.MID</div>' +
      '<button class="sj-midi-btn" id="sj-midi-btn" onclick="sjTogglePlay()">\u25BA PLAY</button>' +
      '<div class="sj-midi-status" id="sj-midi-status">CLICK TO JAM</div>';
    document.body.appendChild(w);
  }

  // ──────────────────────────────────────────────
  // INJECT HIT COUNTER
  // ──────────────────────────────────────────────
  function injectHitCounter() {
    var footer = document.querySelector('.site-disclaimer');
    if (!footer) return;
    var hits = (1337042 + Math.floor(Math.random() * 9999)).toLocaleString();
    var d = document.createElement('div');
    d.className = 'sj-hit-counter';
    d.innerHTML =
      'You are visitor #<span class="sj-digits">' + hits + '</span>' +
      '&nbsp;&nbsp;\u2502&nbsp;&nbsp;' +
      '<span class="sj-netscape">Best viewed in Netscape Navigator 4.0 \u00b7 800\u00d7600</span>';
    footer.appendChild(d);
  }

  // ──────────────────────────────────────────────
  // BOOT
  // ──────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    initStarfield();
    injectMidiWidget();
    injectHitCounter();
  });
})();
