const motionPanel = document.getElementById('walkthrough-panel');
if (motionPanel) {
  const sequences = [
    { phone: false, frames: [
      { image: 'truck-start', caption: 'Open Schedule Departure to choose when the truck can leave.', tap: [0.28, 0.24], duration: 2400, transition: 300 },
      { image: 'truck-calendar', caption: 'The date and time picker opens within the charging flow.', tap: [0.21, 0.548], duration: 2400, transition: 0 },
      { image: 'truck-date', caption: 'Select April 16, then confirm the departure schedule.', tap: [0.28, 0.735], duration: 2600, transition: 300 },
      { image: 'truck-target', caption: 'The schedule is set, and the charge-target decision becomes available.', duration: 2400 }
    ] },
    { phone: false, frames: [
      { image: 'truck-stations', caption: 'Compare travel time, available stalls, charging type, and return time.', tap: [0.28, 0.48], duration: 3000, transition: 300 },
      { image: 'truck-final', caption: 'Select the first station to see its route and expected return time.', tap: [0.28, 0.58], duration: 2800, transition: 300 },
      { image: 'truck-station-alt', caption: 'Compare the second station: a different charging type and return time.', duration: 2800 }
    ] },
    { phone: true, frames: [
      { image: 'mobile-notification', caption: 'The phone notification asks the owner to check the truck and confirm deployment.', tap: [0.51, 0.446], duration: 3200, transition: 600, motion: 'up' },
      { image: 'mobile-deploy', caption: 'Review the safety check. Deploy Truck remains a deliberate action by the owner.', duration: 4200 }
    ] },
    { phone: true, frames: [
      { image: 'mobile-route-live', caption: 'Track the truck on the map, with arrival information and the recall control visible.', tap: [0.80, 0.136], duration: 3200, transition: 400 },
      { image: 'mobile-camera', caption: 'Open the live camera preview to see the charging and camera view.', duration: 3800 }
    ] }
  ];
  const currentImage = document.getElementById('walkthrough-image');
  const nextImage = document.getElementById('motion-next-image');
  const screen = document.getElementById('motion-screen');
  const pointer = document.getElementById('motion-pointer');
  const caption = document.getElementById('walkthrough-caption');
  const progress = document.getElementById('motion-progress-fill');
  const position = document.getElementById('motion-position');
  const playButton = document.getElementById('motion-play');
  const status = document.getElementById('motion-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let sequenceIndex = 0;
  let renderedFrame = -1;
  let elapsed = 0;
  let playing = !reducedMotion.matches;
  let visible = false;
  let ready = false;
  let animationId = 0;
  let lastTime = 0;
  const totalDuration = () => sequences[sequenceIndex].frames.reduce((sum, frame) => sum + frame.duration, 0);

  function updatePlayButton() {
    const ended = elapsed >= totalDuration();
    playButton.textContent = ended ? 'Play again' : playing ? 'Pause' : 'Play';
    playButton.setAttribute('aria-label', ended ? 'Play animation again' : playing ? 'Pause animation' : 'Play animation');
  }

  function render() {
    const sequence = sequences[sequenceIndex];
    let start = 0;
    let frameIndex = sequence.frames.length - 1;
    for (let index = 0; index < sequence.frames.length; index += 1) {
      if (elapsed < start + sequence.frames[index].duration) { frameIndex = index; break; }
      if (index < sequence.frames.length - 1) start += sequence.frames[index].duration;
    }
    const frame = sequence.frames[frameIndex];
    const upcoming = sequence.frames[frameIndex + 1];
    const localTime = elapsed - start;
    if (renderedFrame !== frameIndex) {
      currentImage.src = `assets/${frame.image}.png`;
      currentImage.alt = frame.caption;
      currentImage.width = sequence.phone ? 390 : 1366;
      currentImage.height = sequence.phone ? 845 : 1024;
      nextImage.src = `assets/${(upcoming || frame).image}.png`;
      caption.textContent = frame.caption;
      position.textContent = `${frameIndex + 1} / ${sequence.frames.length}`;
      motionPanel.dataset.frame = String(frameIndex);
      renderedFrame = frameIndex;
    }
    const transition = upcoming && !reducedMotion.matches ? frame.transition || 0 : 0;
    const fraction = transition ? Math.max(0, Math.min(1, (localTime - frame.duration + transition) / transition)) : 0;
    const eased = fraction * fraction * (3 - 2 * fraction);
    nextImage.style.opacity = String(eased);
    currentImage.style.transform = frame.motion === 'up' ? `translateY(${-eased * 100}%)` : '';
    nextImage.style.transform = frame.motion === 'up' ? `translateY(${(1 - eased) * 12}%)` : '';
    const tapTime = frame.duration - (frame.transition || 0) - 550;
    const tapProgress = Math.max(0, Math.min(1, (localTime - tapTime) / 550));
    if (frame.tap && !reducedMotion.matches && localTime > 600 && fraction === 0) {
      pointer.style.left = `${frame.tap[0] * 100}%`;
      pointer.style.top = `${frame.tap[1] * 100}%`;
      pointer.style.opacity = String(Math.min(1, (localTime - 600) / 250));
      pointer.firstElementChild.style.transform = `scale(${0.6 + tapProgress * 1.2})`;
      pointer.firstElementChild.style.opacity = tapProgress > 0 ? String(1 - tapProgress) : '0';
    } else pointer.style.opacity = '0';
    progress.style.transform = `scaleX(${Math.min(1, elapsed / totalDuration())})`;
    updatePlayButton();
  }

  function tick(time) {
    animationId = 0;
    if (!playing || !visible || !ready || document.hidden) { lastTime = 0; return; }
    if (lastTime) elapsed = Math.min(totalDuration(), elapsed + Math.min(100, time - lastTime));
    lastTime = time;
    if (elapsed >= totalDuration()) {
      playing = false;
      status.textContent = 'Sequence complete. Replay or choose another step.';
    }
    render();
    if (playing) animationId = requestAnimationFrame(tick);
  }

  function schedule() {
    if (animationId) cancelAnimationFrame(animationId);
    animationId = 0;
    lastTime = 0;
    render();
    if (playing && visible && ready && !document.hidden) animationId = requestAnimationFrame(tick);
  }

  connectTabs('[data-step]', button => {
    sequenceIndex = Number(button.dataset.step);
    elapsed = 0;
    renderedFrame = -1;
    playing = !reducedMotion.matches;
    motionPanel.setAttribute('aria-labelledby', button.id);
    motionPanel.dataset.sequence = String(sequenceIndex);
    screen.classList.toggle('is-phone', sequences[sequenceIndex].phone);
    status.textContent = reducedMotion.matches ? 'Motion is paused to respect your reduced-motion preference. Use Next frame to explore.' : '';
    schedule();
  });

  playButton.addEventListener('click', () => {
    if (elapsed >= totalDuration()) { elapsed = 0; renderedFrame = -1; }
    playing = !playing;
    status.textContent = playing ? '' : 'Animation paused.';
    schedule();
  });
  document.getElementById('motion-replay').addEventListener('click', () => {
    elapsed = 0;
    renderedFrame = -1;
    playing = !reducedMotion.matches;
    status.textContent = playing ? '' : 'Sequence reset. Use Next frame to explore.';
    schedule();
  });
  document.getElementById('motion-next').addEventListener('click', () => {
    const frames = sequences[sequenceIndex].frames;
    const nextIndex = (renderedFrame + 1) % frames.length;
    elapsed = frames.slice(0, nextIndex).reduce((sum, frame) => sum + frame.duration, 0);
    playing = false;
    schedule();
    status.textContent = frames[nextIndex].caption;
  });
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    schedule();
  }, { threshold: 0.2 }).observe(motionPanel);
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      playing = false;
      status.textContent = 'Motion paused. Use Next frame to explore.';
    }
    schedule();
  });
  const imageNames = [...new Set(sequences.flatMap(sequence => sequence.frames.map(frame => frame.image)))];
  Promise.all(imageNames.map(name => new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = `assets/${name}.png`;
  }))).then(results => {
    ready = results.every(Boolean);
    if (!ready) { playing = false; status.textContent = 'Some screens could not load. Reload the page to try again.'; }
    schedule();
  });
  motionPanel.dataset.sequence = '0';
  render();
}
