(() => {
  "use strict";

  const prankScreen = document.getElementById("prankScreen");
  const celebrationScreen = document.getElementById("celebrationScreen");
  const surpriseStage = document.getElementById("surpriseStage");
  const surpriseButton = document.getElementById("surpriseButton");
  const prankCopy = document.getElementById("prankCopy");
  const messageArea = document.getElementById("messageArea");
  const attemptMessage = document.getElementById("attemptMessage");
  const restartButton = document.getElementById("restartButton");
  const shareButton = document.getElementById("shareButton");
  const soundButton = document.getElementById("soundButton");
  const soundIcon = document.getElementById("soundIcon");
  const soundLabel = document.getElementById("soundLabel");
  const newYearVoice = document.getElementById("newYearVoice");
  const countdown = document.getElementById("countdown");
  const canvas = document.getElementById("fireworksCanvas");
  const confettiContainer = document.getElementById("confettiContainer");
  const balloonContainer = document.getElementById("balloonContainer");

  const attemptMessages = [
    "Oops! You missed it! 😂",
    "Almost there! Try again! 😜",
    "Haha! You really want your surprise, don't you? 🤣",
    "One last chance... Just kidding! 😂",
    "Okay okay! You deserve this surprise! ❤️"
  ];

  let attemptCount = 0;
  let isCelebrating = false;
  let soundMuted = false;
  let audioContext = null;
  let audioMasterGain = null;
  let noiseBuffer = null;
  let celebrationTimer = null;
  let voiceTimer = null;
  let lastAttemptTime = 0;
  let resizeTimer = null;
  let lastPointerAttempt = null;
  let suppressNextClick = false;
  let lastFireworkSoundTime = 0;

  function createStars(containerId, count, className) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.replaceChildren();
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement("span");
      star.className = className;
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.setProperty("--duration", `${1.2 + Math.random() * 2.8}s`);
      star.style.setProperty("--delay", `${Math.random() * -3}s`);
      container.appendChild(star);
    }
  }

  function setAnimatedMessage(message) {
    messageArea.classList.add("is-changing");
    window.setTimeout(() => {
      attemptMessage.textContent = message;
      messageArea.classList.remove("is-changing");
    }, 220);
  }

  function rectanglesOverlap(first, second, padding = 12) {
    return !(
      first.right + padding < second.left ||
      first.left - padding > second.right ||
      first.bottom + padding < second.top ||
      first.top - padding > second.bottom
    );
  }

  function moveSurpriseButton() {
    if (attemptCount >= 5 || isCelebrating) return;

    const stageRect = surpriseStage.getBoundingClientRect();
    const copyRect = prankCopy.getBoundingClientRect();
    const messageRect = messageArea.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const margin = 20;
    const stageWidth = stageRect.width;
    const stageHeight = stageRect.height;
    const maxLeft = Math.max(margin, viewportWidth - stageWidth - margin);
    const maxTop = Math.max(margin, viewportHeight - stageHeight - margin);
    let chosenPosition = null;
    let bestPosition = null;
    let lowestOverlap = Infinity;

    for (let i = 0; i < 100; i += 1) {
      const left = margin + Math.random() * Math.max(0, maxLeft - margin);
      const top = margin + Math.random() * Math.max(0, maxTop - margin);
      const candidate = {
        left,
        top,
        right: left + stageWidth,
        bottom: top + stageHeight
      };

      const overlapsCopy = rectanglesOverlap(candidate, copyRect, 18);
      const overlapsMessage = rectanglesOverlap(candidate, messageRect, 18);
      const overlapScore = (overlapsCopy ? 1 : 0) + (overlapsMessage ? 1 : 0);
      if (overlapScore < lowestOverlap) {
        lowestOverlap = overlapScore;
        bestPosition = candidate;
      }

      if (
        !overlapsCopy &&
        !overlapsMessage
      ) {
        chosenPosition = candidate;
        break;
      }
    }

    if (!chosenPosition) {
      chosenPosition = bestPosition;
    }

    surpriseStage.style.left = `${chosenPosition.left}px`;
    surpriseStage.style.bottom = "auto";
    surpriseStage.style.top = `${chosenPosition.top}px`;
    surpriseStage.classList.add("is-moving");
  }

  function registerAttempt(pointerType) {
    const now = Date.now();
    if (now - lastAttemptTime < 180) return;
    lastAttemptTime = now;

    if (attemptCount >= 5 || isCelebrating) return;

    attemptCount += 1;
    setAnimatedMessage(attemptMessages[attemptCount - 1]);

    if (attemptCount < 5) {
      moveSurpriseButton();
      return;
    }

    surpriseButton.classList.add("is-ready");
    surpriseStage.classList.remove("is-moving");
    surpriseStage.style.left = "50%";
    surpriseStage.style.top = "auto";
    surpriseStage.style.bottom = "24px";
  }

  surpriseButton.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse" && attemptCount < 5) {
      registerAttempt("mouse");
    }
  });

  surpriseButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    lastPointerAttempt = event.pointerType;

    if (attemptCount < 5) {
      suppressNextClick = true;
      registerAttempt(event.pointerType);
    }
  });

  surpriseButton.addEventListener("click", (event) => {
    event.preventDefault();
    if (suppressNextClick) {
      suppressNextClick = false;
      lastPointerAttempt = null;
      return;
    }
    if (attemptCount >= 5) {
      startCelebration();
    } else {
      registerAttempt(lastPointerAttempt || "keyboard");
      lastPointerAttempt = null;
    }
  });

  function startCelebration() {
    if (isCelebrating) return;
    isCelebrating = true;
    surpriseButton.classList.remove("is-ready");
    getAudioContext();

    prankScreen.classList.add("is-leaving");
    celebrationScreen.classList.add("is-visible");
    celebrationScreen.setAttribute("aria-hidden", "false");
    createConfetti();
    createBalloons();
    runCountdown();
  }

  function runCountdown() {
    let value = 3;
    countdown.textContent = String(value);
    countdown.classList.add("is-running");
    playCountdownCue(value);

    celebrationTimer = window.setInterval(() => {
      countdown.classList.remove("is-running");
      void countdown.offsetWidth;
      value -= 1;

      if (value > 0) {
        countdown.textContent = String(value);
        playCountdownCue(value);
      } else if (value === 0) {
        countdown.textContent = "2027";
        playCountdownCue(0);
      } else {
        window.clearInterval(celebrationTimer);
        countdown.style.display = "none";
        celebrationScreen.classList.add("is-revealed");
        startFireworks();
        voiceTimer = window.setTimeout(playNewYearVoice, 750);
      }

      countdown.classList.add("is-running");
    }, 900);
  }

  function createConfetti() {
    confettiContainer.replaceChildren();
    const colors = ["#ffda6a", "#ff6fa3", "#83d4ff", "#a77cff", "#72e0bb", "#ffffff"];
    for (let i = 0; i < 90; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty("--size", `${5 + Math.random() * 8}px`);
      piece.style.setProperty("--color", colors[i % colors.length]);
      piece.style.setProperty("--fall", `${5 + Math.random() * 6}s`);
      piece.style.setProperty("--delay", `${Math.random() * -8}s`);
      piece.style.setProperty("--drift", `${-120 + Math.random() * 240}px`);
      confettiContainer.appendChild(piece);
    }
  }

  function createBalloons() {
    balloonContainer.replaceChildren();
    const colors = ["linear-gradient(135deg,#ff6f9f,#c84ed8)", "linear-gradient(135deg,#ffcf69,#f58a57)", "linear-gradient(135deg,#74d7ff,#645cf0)", "linear-gradient(135deg,#80e4bd,#32b58b)"];
    for (let i = 0; i < 10; i += 1) {
      const balloon = document.createElement("span");
      balloon.className = "balloon";
      balloon.style.left = `${3 + Math.random() * 94}%`;
      balloon.style.setProperty("--balloon", colors[i % colors.length]);
      balloon.style.setProperty("--rise", `${9 + Math.random() * 7}s`);
      balloon.style.setProperty("--delay", `${Math.random() * -12}s`);
      balloonContainer.appendChild(balloon);
    }
  }

  function startFireworks() {
    const context = canvas.getContext("2d");
    if (!context) return;

    let particles = [];
    let animationFrame = null;

    function resizeCanvas() {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * pixelRatio;
      canvas.height = window.innerHeight * pixelRatio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    function burst() {
      const x = 70 + Math.random() * (window.innerWidth - 140);
      const y = 60 + Math.random() * (window.innerHeight * 0.48);
      const colors = ["#ffd76a", "#ff79ab", "#81d7ff", "#a78bfa", "#77e1bd"];
      const color = colors[Math.floor(Math.random() * colors.length)];
      playFireworkSound();

      for (let i = 0; i < 38; i += 1) {
        const angle = (Math.PI * 2 * i) / 38;
        const speed = 1.4 + Math.random() * 3.2;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          color,
          size: 1.5 + Math.random() * 1.5
        });
      }
    }

    function animate() {
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      particles = particles.filter((particle) => particle.alpha > 0.04);

      particles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.018;
        particle.vx *= 0.992;
        particle.alpha *= 0.976;
        context.globalAlpha = particle.alpha;
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      });

      context.globalAlpha = 1;
      if (Math.random() < 0.035) burst();
      animationFrame = window.requestAnimationFrame(animate);
    }

    resizeCanvas();
    burst();
    burst();
    animate();

    window.addEventListener("resize", resizeCanvas);
    canvas.dataset.animationFrame = String(animationFrame);
  }

  function getAudioContext() {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContext = new AudioContextClass();
      audioMasterGain = audioContext.createGain();
      audioMasterGain.gain.value = soundMuted ? 0 : 0.72;
      audioMasterGain.connect(audioContext.destination);

      noiseBuffer = audioContext.createBuffer(1, audioContext.sampleRate * 2, audioContext.sampleRate);
      const noise = noiseBuffer.getChannelData(0);
      for (let i = 0; i < noise.length; i += 1) {
        noise[i] = Math.random() * 2 - 1;
      }
    }
    if (audioContext.state === "suspended") audioContext.resume();
    return audioContext;
  }

  function playCountdownCue(number) {
    if (soundMuted) return;
    const context = getAudioContext();
    if (!context) return;

    const now = context.currentTime;
    const notes = number === 0 ? [523.25, 659.25, 783.99] : [0, 440, 523.25, 659.25][number];
    const frequencies = number === 0 ? notes : [notes, notes * 1.5];

    frequencies.forEach((frequency, index) => {
      const start = now + (number === 0 ? index * 0.11 : 0);
      const duration = number === 0 ? 0.48 : 0.3;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = index === 0 ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(number === 0 ? 0.24 : 0.2, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(audioMasterGain);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    });

    if (number > 0) {
      const thump = context.createOscillator();
      const thumpEnvelope = context.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(105, now);
      thump.frequency.exponentialRampToValueAtTime(58, now + 0.16);
      thumpEnvelope.gain.setValueAtTime(0.0001, now);
      thumpEnvelope.gain.exponentialRampToValueAtTime(0.2, now + 0.01);
      thumpEnvelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      thump.connect(thumpEnvelope);
      thumpEnvelope.connect(audioMasterGain);
      thump.start(now);
      thump.stop(now + 0.22);
    }
  }

  function playFireworkSound() {
    const now = Date.now();
    if (soundMuted || now - lastFireworkSoundTime < 720) return;
    lastFireworkSoundTime = now;

    const context = getAudioContext();
    if (!context) return;

    const startTime = context.currentTime;

    const boomNoise = context.createBufferSource();
    boomNoise.buffer = noiseBuffer;
    const boomFilter = context.createBiquadFilter();
    boomFilter.type = "lowpass";
    boomFilter.frequency.setValueAtTime(1800, startTime);
    boomFilter.frequency.exponentialRampToValueAtTime(180, startTime + 0.55);
    const boomEnvelope = context.createGain();
    boomEnvelope.gain.setValueAtTime(0.0001, startTime);
    boomEnvelope.gain.exponentialRampToValueAtTime(0.62, startTime + 0.012);
    boomEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.62);
    boomNoise.connect(boomFilter);
    boomFilter.connect(boomEnvelope);
    boomEnvelope.connect(audioMasterGain);
    boomNoise.start(startTime);
    boomNoise.stop(startTime + 0.64);

    const lowBoom = context.createOscillator();
    const lowBoomEnvelope = context.createGain();
    lowBoom.type = "sine";
    lowBoom.frequency.setValueAtTime(92, startTime);
    lowBoom.frequency.exponentialRampToValueAtTime(38, startTime + 0.38);
    lowBoomEnvelope.gain.setValueAtTime(0.0001, startTime);
    lowBoomEnvelope.gain.exponentialRampToValueAtTime(0.42, startTime + 0.015);
    lowBoomEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.48);
    lowBoom.connect(lowBoomEnvelope);
    lowBoomEnvelope.connect(audioMasterGain);
    lowBoom.start(startTime);
    lowBoom.stop(startTime + 0.5);

    for (let i = 0; i < 22; i += 1) {
      const crackleStart = startTime + 0.025 + Math.random() * 0.48;
      const crackleLength = 0.025 + Math.random() * 0.075;
      const crackle = context.createBufferSource();
      const crackleFilter = context.createBiquadFilter();
      const crackleEnvelope = context.createGain();
      crackle.buffer = noiseBuffer;
      crackleFilter.type = "bandpass";
      crackleFilter.frequency.value = 1400 + Math.random() * 4200;
      crackleFilter.Q.value = 0.7 + Math.random() * 1.4;
      crackleEnvelope.gain.setValueAtTime(0.0001, crackleStart);
      crackleEnvelope.gain.exponentialRampToValueAtTime(0.2 + Math.random() * 0.18, crackleStart + 0.006);
      crackleEnvelope.gain.exponentialRampToValueAtTime(0.0001, crackleStart + crackleLength);
      crackle.connect(crackleFilter);
      crackleFilter.connect(crackleEnvelope);
      crackleEnvelope.connect(audioMasterGain);
      crackle.start(crackleStart);
      crackle.stop(crackleStart + crackleLength + 0.01);
    }

    const sparkle = context.createOscillator();
    const sparkleEnvelope = context.createGain();
    sparkle.type = "sine";
    sparkle.frequency.setValueAtTime(1250 + Math.random() * 900, startTime + 0.08);
    sparkle.frequency.exponentialRampToValueAtTime(520, startTime + 0.7);
    sparkleEnvelope.gain.setValueAtTime(0.0001, startTime + 0.08);
    sparkleEnvelope.gain.exponentialRampToValueAtTime(0.09, startTime + 0.11);
    sparkleEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.72);
    sparkle.connect(sparkleEnvelope);
    sparkleEnvelope.connect(audioMasterGain);
    sparkle.start(startTime + 0.08);
    sparkle.stop(startTime + 0.74);

    const launch = context.createOscillator();
    const launchEnvelope = context.createGain();
    launch.type = "sine";
    launch.frequency.setValueAtTime(320 + Math.random() * 120, startTime);
    launch.frequency.exponentialRampToValueAtTime(1050 + Math.random() * 350, startTime + 0.34);
    launchEnvelope.gain.setValueAtTime(0.0001, startTime);
    launchEnvelope.gain.exponentialRampToValueAtTime(0.08, startTime + 0.12);
    launchEnvelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.38);
    launch.connect(launchEnvelope);
    launchEnvelope.connect(audioMasterGain);
    launch.start(startTime);
    launch.stop(startTime + 0.4);
  }

  function playNewYearVoice() {
    if (soundMuted) return;

    if (audioMasterGain && audioContext) {
      audioMasterGain.gain.setTargetAtTime(0.24, audioContext.currentTime, 0.12);
    }
    newYearVoice.volume = 0.76;
    newYearVoice.currentTime = 0;
    newYearVoice.onended = restoreFireworkVolume;
    const playback = newYearVoice.play();
    if (playback) {
      playback.catch(() => {
        if (!speakWithBrowserVoice()) restoreFireworkVolume();
      });
    }
  }

  function restoreFireworkVolume() {
    if (audioMasterGain && audioContext) {
      audioMasterGain.gain.setTargetAtTime(soundMuted ? 0 : 0.72, audioContext.currentTime, 0.3);
    }
  }

  function speakWithBrowserVoice() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance || soundMuted) return false;

    const utterance = new window.SpeechSynthesisUtterance("Happy New Year!");
    const voices = window.speechSynthesis.getVoices();
    const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
    const preferredVoice = englishVoices.find((voice) =>
      /female|samantha|victoria|karen|zira|susan|ava|serena|tessa|fiona|moira|allison|aria|jenny/i.test(voice.name)
    );

    utterance.voice = preferredVoice || englishVoices[0] || null;
    utterance.lang = utterance.voice?.lang || "en-US";
    utterance.rate = 0.88;
    utterance.pitch = 1.16;
    utterance.volume = 0.75;
    utterance.onend = restoreFireworkVolume;
    utterance.onerror = restoreFireworkVolume;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    return true;
  }

  async function shareSurprise() {
    const shareData = {
      title: "Happy New Year 2027!",
      text: "Try to catch the surprise button! 🎉",
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      shareButton.lastChild.textContent = " Link copied!";
      window.setTimeout(() => {
        shareButton.lastChild.textContent = " Share";
      }, 1800);
    } catch (_error) {
      window.prompt("Copy this link:", window.location.href);
    }
  }

  function resetExperience() {
    window.clearInterval(celebrationTimer);
    window.clearTimeout(voiceTimer);
    newYearVoice.pause();
    newYearVoice.currentTime = 0;
    restoreFireworkVolume();
    window.speechSynthesis?.cancel();
    attemptCount = 0;
    isCelebrating = false;
    lastAttemptTime = 0;
    lastPointerAttempt = null;
    suppressNextClick = false;
    surpriseButton.classList.remove("is-ready");
    surpriseStage.classList.remove("is-moving");
    surpriseStage.removeAttribute("style");
    setAnimatedMessage("Only one click away from happiness!");

    celebrationScreen.classList.remove("is-visible", "is-revealed");
    celebrationScreen.setAttribute("aria-hidden", "true");
    prankScreen.classList.remove("is-leaving");
    countdown.style.display = "grid";
    countdown.textContent = "3";
  }

  soundButton.addEventListener("click", () => {
    soundMuted = !soundMuted;
    const context = getAudioContext();
    if (audioMasterGain && context) {
      audioMasterGain.gain.setTargetAtTime(soundMuted ? 0 : 0.72, context.currentTime, 0.035);
    }
    newYearVoice.muted = soundMuted;
    if (soundMuted) {
      newYearVoice.pause();
      window.speechSynthesis?.cancel();
    }
    soundButton.setAttribute("aria-pressed", String(!soundMuted));
    soundButton.setAttribute("aria-label", soundMuted ? "Turn on celebration sound" : "Mute celebration sound");
    soundIcon.textContent = soundMuted ? "🔇" : "🔊";
    soundLabel.textContent = soundMuted ? "Sound off" : "Sound on";
  });

  restartButton.addEventListener("click", resetExperience);
  shareButton.addEventListener("click", shareSurprise);
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!isCelebrating && attemptCount > 0 && attemptCount < 5) {
        moveSurpriseButton();
      }
    }, 120);
  });

  createStars("backgroundStars", 90, "background-star");
  createStars("celebrationStars", 110, "celebration-star");
})();
