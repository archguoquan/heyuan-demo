/* =========================================================
   MEDIA：宣传片播音解说 + 电影感背景配乐引擎（零外部依赖）
   - 播音：优先播放预置高保真播音 MP3（离线单文件自动读 __ASSETS__）；
           后台自定义文案或新增影片自动回退浏览器 zh-CN 语音合成
   - 配乐：Web Audio 立体声混响 + 温暖弦乐铺底 + 柔和钢琴琶音（3 套风格）
   - 闪避：播音开口时配乐平滑压低，停顿时自然回升
   ========================================================= */
(function () {
  "use strict";

  const BGM_STYLES = {
    epic: {
      name: "恢弘启航（钢琴弦乐）", bpm: 72,
      chords: [
        [261.63, 329.63, 392.00, 493.88, 587.33], // Cmaj9
        [246.94, 293.66, 392.00, 440.00, 587.33], // Gadd9/B
        [220.00, 261.63, 329.63, 392.00, 493.88], // Am9
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
        [146.83, 220.00, 261.63, 329.63, 349.23], // Dm9
        [164.81, 261.63, 329.63, 392.00, 523.25], // C/E
        [174.61, 220.00, 261.63, 329.63, 440.00], // Fmaj7
        [196.00, 246.94, 293.66, 392.00, 440.00]  // G6
      ],
      bass: [65.41, 61.74, 55.00, 43.65, 73.42, 82.41, 87.31, 98.00],
      arp: [523.25, 659.25, 783.99, 587.33, 659.25, 880.00, 783.99, 659.25],
      padCutoff: 960, padVol: 0.24, pianoVol: 0.16, bassVol: 0.14
    },
    tech: {
      name: "现代科技（产教实训）", bpm: 86,
      chords: [
        [293.66, 369.99, 440.00, 554.37, 659.25], // Dmaj9
        [277.18, 329.63, 440.00, 554.37, 659.25], // A/C#
        [246.94, 293.66, 369.99, 440.00, 554.37], // Bm9
        [196.00, 246.94, 293.66, 369.99, 440.00]  // Gmaj7
      ],
      bass: [73.42, 69.30, 61.74, 49.00],
      arp: [587.33, 739.99, 880.00, 1108.73, 880.00, 739.99, 659.25, 880.00],
      padCutoff: 1350, padVol: 0.20, pianoVol: 0.18, bassVol: 0.13
    },
    warm: {
      name: "温暖人文（校园文化）", bpm: 66,
      chords: [
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
        [164.81, 196.00, 261.63, 329.63, 392.00], // C/E
        [146.83, 220.00, 261.63, 349.23, 392.00], // Dm7(11)
        [233.08, 293.66, 349.23, 440.00, 523.25]  // Bbmaj9
      ],
      bass: [87.31, 82.41, 73.42, 58.27],
      arp: [523.25, 587.33, 659.25, 783.99, 698.46, 587.33, 523.25, 440.00],
      padCutoff: 880, padVol: 0.22, pianoVol: 0.18, bassVol: 0.11
    },
    none: { name: "无背景音乐", bpm: 72 }
  };

  const state = {
    voiceOn: true,
    bgmOn: true,
    bgmStyle: "epic",
    volume: 0.85,
    playing: false,
    speaking: false,
    autoplayBlocked: false,
    currentAudioSrc: ""
  };

  let ctx = null, masterGain = null, bgmGain = null, duckGain = null, reverbNode = null, padFilter = null;
  let bgmTimer = null, bgmStep = 0, bgmRunning = false;
  let audioEl = null, breathTimer = null, silentTimer = null, previewTimer = null;
  let lastChapterOpts = null;
  const subs = [];

  function emitState() { subs.forEach(fn => { try { fn({ ...state }); } catch (e) {} }); }
  function resolveAsset(src) {
    if (!src) return "";
    if (window.__ASSETS__ && window.__ASSETS__[src]) return window.__ASSETS__[src];
    return src;
  }

  // ---------- Web Audio 初始化与立体声混响 ----------
  function ensureCtx() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = state.volume;
    masterGain.connect(ctx.destination);

    duckGain = ctx.createGain();
    duckGain.gain.value = 1.0;
    duckGain.connect(masterGain);

    bgmGain = ctx.createGain();
    bgmGain.gain.value = state.bgmOn ? 0.44 : 0.0001;
    bgmGain.connect(duckGain);

    padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 1000;
    padFilter.Q.value = 0.6;

    // 程序化生成 2.4 秒温暖厅堂立体声脉冲响应
    const rate = ctx.sampleRate, len = Math.floor(rate * 2.4);
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.6);
        const white = (Math.random() * 2 - 1) * decay;
        lp = lp * 0.72 + white * 0.28; // 温暖高频衰减
        d[i] = lp * 0.55;
      }
    }
    reverbNode = ctx.createConvolver();
    reverbNode.buffer = ir;

    const dry = ctx.createGain(); dry.gain.value = 0.55;
    const wet = ctx.createGain(); wet.gain.value = 0.65;
    padFilter.connect(dry); dry.connect(bgmGain);
    padFilter.connect(reverbNode); reverbNode.connect(wet); wet.connect(bgmGain);
    return ctx;
  }

  function playPadChord(freqs, dur, vol) {
    if (!ctx) return;
    const now = ctx.currentTime;
    freqs.forEach((f, i) => {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.type = "triangle"; o2.type = "sine";
      o1.frequency.value = f;
      o2.frequency.value = f * (i % 2 === 0 ? 1.003 : 0.997); // 柔和合唱厚度
      const peak = vol / freqs.length;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak, now + 1.15);
      g.gain.setValueAtTime(peak * 0.9, now + Math.max(1.2, dur - 1.2));
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.4);
      o1.connect(g); o2.connect(g); g.connect(padFilter);
      o1.start(now); o2.start(now);
      o1.stop(now + dur + 0.45); o2.stop(now + dur + 0.45);
    });
  }

  function playBass(freq, dur, vol) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(bgmGain);
    o.start(now); o.stop(now + dur + 0.05);
  }

  function playPianoNote(freq, delay, vol) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o1.type = "sine"; o2.type = "triangle";
    o1.frequency.value = freq;
    o2.frequency.value = freq * 2;
    const g2 = ctx.createGain(); g2.gain.value = 0.14;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.exponentialRampToValueAtTime(vol * 0.28, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
    o1.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(padFilter);
    o1.start(t); o2.start(t);
    o1.stop(t + 2.2); o2.stop(t + 2.2);
  }

  function startBgm(styleKey) {
    if (styleKey) state.bgmStyle = BGM_STYLES[styleKey] ? styleKey : "epic";
    clearTimeout(previewTimer);
    if (!state.bgmOn || state.bgmStyle === "none") { stopBgm(); return; }
    if (!ensureCtx()) return;
    const cfg = BGM_STYLES[state.bgmStyle];
    if (padFilter) padFilter.frequency.setTargetAtTime(cfg.padCutoff, ctx.currentTime, 0.2);
    bgmGain.gain.setTargetAtTime(0.46, ctx.currentTime, 0.25);
    if (bgmRunning) return;
    bgmRunning = true;
    const barMs = (60 / cfg.bpm) * 4 * 1000;
    const beatSec = 60 / cfg.bpm;
    function tickBar() {
      if (!bgmRunning || !state.bgmOn || state.bgmStyle === "none") return;
      const c = BGM_STYLES[state.bgmStyle];
      const ci = bgmStep % c.chords.length;
      playPadChord(c.chords[ci], beatSec * 4.2, c.padVol);
      playBass(c.bass[ci], beatSec * 3.8, c.bassVol);
      // 柔和错拍钢琴点缀（每小节 3-4 个音）
      const pattern = state.bgmStyle === "tech" ? [0, 0.5, 1.5, 2.0, 3.0, 3.5] : [0, 1.0, 2.0, 3.0];
      pattern.forEach((b, k) => {
        const note = c.arp[(bgmStep * 3 + k) % c.arp.length];
        const vel = c.pianoVol * (k === 0 ? 1.0 : 0.68 + (k % 2) * 0.16);
        playPianoNote(note, b * beatSec, vel);
      });
      bgmStep++;
      bgmTimer = setTimeout(tickBar, barMs);
    }
    tickBar();
  }

  function stopBgm() {
    bgmRunning = false;
    clearTimeout(bgmTimer); bgmTimer = null;
    if (ctx && bgmGain) bgmGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2);
  }

  function setDuck(on) {
    state.speaking = !!on;
    if (ctx && duckGain) {
      duckGain.gain.cancelScheduledValues(ctx.currentTime);
      duckGain.gain.setTargetAtTime(on ? 0.28 : 1.0, ctx.currentTime, on ? 0.12 : 0.35);
    }
    emitState();
  }

  // ---------- 播音播放（MP3 优先 + Web Speech 兜底） ----------
  function stopVoice() {
    clearTimeout(breathTimer); breathTimer = null;
    clearInterval(silentTimer); silentTimer = null;
    if (audioEl) {
      try { audioEl.onended = null; audioEl.ontimeupdate = null; audioEl.onerror = null; audioEl.pause(); audioEl.currentTime = 0; } catch (e) {}
    }
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    setDuck(false);
  }

  function speakFallback(text, onProgress, onEnd) {
    if (!window.speechSynthesis || !text) return runVisualTimer(8.5, onProgress, onEnd);
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN"; u.rate = 0.96; u.pitch = 1.0; u.volume = state.volume;
      const voices = window.speechSynthesis.getVoices() || [];
      const zh = voices.find(v => /zh[-_]CN/i.test(v.lang) && /Yunyang|Xiaoxiao|Tingting|Enhanced|Neural/i.test(v.name)) || voices.find(v => /zh/i.test(v.lang));
      if (zh) u.voice = zh;
      const est = Math.max(4, text.length / 4.2);
      const t0 = Date.now();
      u.onstart = () => setDuck(true);
      silentTimer = setInterval(() => {
        const el = (Date.now() - t0) / 1000;
        onProgress && onProgress(Math.min(0.98, el / est), el, est);
      }, 150);
      u.onend = () => {
        clearInterval(silentTimer); setDuck(false);
        onProgress && onProgress(1, est, est);
        breathTimer = setTimeout(() => onEnd && onEnd(), 1100);
      };
      u.onerror = () => { clearInterval(silentTimer); setDuck(false); runVisualTimer(8, onProgress, onEnd); };
      window.speechSynthesis.speak(u);
    } catch (e) { runVisualTimer(8, onProgress, onEnd); }
  }

  function runVisualTimer(sec, onProgress, onEnd) {
    const t0 = Date.now();
    silentTimer = setInterval(() => {
      const el = (Date.now() - t0) / 1000;
      const r = Math.min(1, el / sec);
      onProgress && onProgress(r, el, sec);
      if (r >= 1) { clearInterval(silentTimer); onEnd && onEnd(); }
    }, 120);
  }

  function playChapter(opts) {
    const { audio, text, bgm, onProgress, onEnd } = opts || {};
    stopVoice();
    state.playing = true;
    state.autoplayBlocked = false;
    lastChapterOpts = opts || null;
    if (bgm) state.bgmStyle = BGM_STYLES[bgm] ? bgm : state.bgmStyle;
    if (state.bgmOn && state.bgmStyle !== "none") startBgm(state.bgmStyle);
    emitState();

    if (!state.voiceOn) {
      return runVisualTimer(9, onProgress, onEnd);
    }
    const src = resolveAsset(audio);
    if (!src) return speakFallback(text, onProgress, onEnd);

    if (!audioEl) audioEl = new Audio();
    audioEl.muted = false;
    audioEl.volume = state.volume;
    audioEl.src = src;
    state.currentAudioSrc = src;
    audioEl.onplay = () => { state.autoplayBlocked = false; setDuck(!audioEl.muted); };
    audioEl.ontimeupdate = () => {
      if (audioEl.duration > 0) onProgress && onProgress(audioEl.currentTime / audioEl.duration, audioEl.currentTime, audioEl.duration);
    };
    audioEl.onended = () => {
      setDuck(false);
      onProgress && onProgress(1, audioEl.duration || 8, audioEl.duration || 8);
      breathTimer = setTimeout(() => { if (state.playing) onEnd && onEnd(); }, 1100);
    };
    audioEl.onerror = () => { setDuck(false); speakFallback(text, onProgress, onEnd); };
    const p = audioEl.play();
    if (p && p.catch) {
      p.catch(() => {
        // 浏览器策略拦截自动播放时，回退静默计时但不报错，等待用户点击解锁声音
        state.autoplayBlocked = true;
        setDuck(false);
        runVisualTimer(9, onProgress, onEnd);
      });
    }
  }

  function stopAll() {
    state.playing = false;
    state.autoplayBlocked = false;
    lastChapterOpts = null;
    stopVoice();
    stopBgm();
    emitState();
  }

  function setVoiceOn(v) {
    state.voiceOn = !!v;
    if (state.playing) {
      if (!state.voiceOn) {
        if (audioEl && !audioEl.paused) {
          audioEl.muted = true;
          setDuck(false);
        } else {
          stopVoice();
          if (lastChapterOpts) runVisualTimer(8, lastChapterOpts.onProgress, lastChapterOpts.onEnd);
        }
      } else {
        if (audioEl && !audioEl.paused && audioEl.muted) {
          audioEl.muted = false;
          setDuck(true);
        } else if (lastChapterOpts) {
          playChapter(lastChapterOpts);
          return;
        }
      }
    } else if (!state.voiceOn) {
      stopVoice();
    }
    emitState();
  }
  function setBgmOn(v) {
    state.bgmOn = !!v;
    if (state.bgmOn && state.playing && state.bgmStyle !== "none") startBgm(state.bgmStyle);
    else if (!state.bgmOn) stopBgm();
    emitState();
  }
  function setBgmStyle(k) {
    if (!BGM_STYLES[k]) return;
    state.bgmStyle = k;
    if (k === "none") stopBgm();
    else if (state.bgmOn && (state.playing || bgmRunning)) { stopBgm(); startBgm(k); }
    emitState();
  }
  function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, +v || 0));
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(state.volume, ctx.currentTime, 0.05);
    if (audioEl) audioEl.volume = state.volume;
    emitState();
  }
  function previewBgm(styleKey, ms = 7000) {
    clearTimeout(previewTimer);
    const prevOn = state.bgmOn;
    state.bgmOn = true;
    stopBgm();
    startBgm(styleKey);
    previewTimer = setTimeout(() => { if (!state.playing) { stopBgm(); state.bgmOn = prevOn; emitState(); } }, ms);
  }

  // 监听页面隐藏自动静音释放资源
  document.addEventListener("visibilitychange", () => { if (document.hidden && state.playing) stopAll(); });

  window.MEDIA = {
    BGM_STYLES, state,
    playChapter, stopAll, stopVoice, startBgm, stopBgm, previewBgm,
    setVoiceOn, setBgmOn, setBgmStyle, setVolume,
    onChange(fn) { subs.push(fn); return () => { const i = subs.indexOf(fn); if (i >= 0) subs.splice(i, 1); }; }
  };
})();
