import { contactTime, prepareRacket, totalDuration, type ServeAnimationData } from './serve-engine';

const LOOP_PAUSE = 1.2; // secondes réelles entre deux boucles
const SLOWMO_WINDOW = 0.14; // secondes autour du contact jouées au ralenti
const SLOWMO_FACTOR = 0.25;

/** Pilote le temps de l'animation et les contrôles ; la scène 3D est chargée à la demande. */
export class ServePlayer {
  private data: ServeAnimationData;
  private duration: number;
  private contact: number;
  private t = 0;
  private speed = 0.5;
  private slowmo = true;
  private playing = false;
  private last = 0;
  private endWait = 0;
  private scene: { update(t: number): void; setCamera(p: unknown): void } | null = null;
  private caption: HTMLElement;
  private captionDetail: HTMLElement;
  private playBtn: HTMLButtonElement;
  private progress: HTMLInputElement;
  private eventButtons: HTMLButtonElement[];
  private raf = 0;

  constructor(private root: HTMLElement) {
    this.data = JSON.parse(root.dataset.serve ?? '{}') as ServeAnimationData;
    this.duration = totalDuration(this.data);
    this.contact = contactTime(this.data.ball);

    const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
    this.caption = q('[data-role="caption"]');
    this.captionDetail = q('[data-role="caption-detail"]');
    this.playBtn = q('[data-role="play"]');
    this.progress = q('[data-role="progress"]');
    this.eventButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-role="event"]'));

    this.bindControls();
    this.renderUi();

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) void this.ensureScene();
          if (e.isIntersecting && !this.playing && this.t === 0 && !this.reducedMotion()) this.play();
          if (!e.isIntersecting && this.playing) this.pause();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(root);
  }

  private reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private loading: Promise<void> | null = null;

  /** Charge Three.js seulement quand l'animation devient visible. */
  private ensureScene() {
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const host = this.root.querySelector<HTMLElement>('[data-role="stage"]')!;
      try {
        const { ServeScene, CAMERAS } = await import('./serve-scene');
        const scene = new ServeScene(host, this.data, prepareRacket(this.data), this.contact);
        this.scene = scene as unknown as typeof this.scene;
        host.classList.add('ready');
        if (import.meta.env.DEV) Object.assign(host, { __scene: scene, __cams: CAMERAS });
        this.root.querySelectorAll<HTMLButtonElement>('[data-role="camera"]').forEach((b) => {
          b.addEventListener('click', () => {
            const preset = CAMERAS.find((c) => c.id === b.dataset.camera);
            if (preset) scene.setCamera(preset);
            this.root
              .querySelectorAll('[data-role="camera"]')
              .forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
          });
        });
        scene.update(this.t);
      } catch (err) {
        console.error(err);
        host.classList.add('failed');
      }
    })();
    return this.loading;
  }

  private bindControls() {
    this.playBtn.addEventListener('click', () => (this.playing ? this.pause() : this.play()));

    this.root.querySelector('[data-role="restart"]')?.addEventListener('click', () => {
      this.seek(0);
      this.play();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-role="speed"]').forEach((b) => {
      b.addEventListener('click', () => {
        this.speed = Number(b.dataset.speed);
        this.root
          .querySelectorAll('[data-role="speed"]')
          .forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      });
    });

    const slow = this.root.querySelector<HTMLButtonElement>('[data-role="slowmo"]');
    slow?.addEventListener('click', () => {
      this.slowmo = !this.slowmo;
      slow.setAttribute('aria-pressed', String(this.slowmo));
    });

    this.root.querySelector('[data-role="prev"]')?.addEventListener('click', () => this.stepEvent(-1));
    this.root.querySelector('[data-role="next"]')?.addEventListener('click', () => this.stepEvent(1));

    this.eventButtons.forEach((b) =>
      b.addEventListener('click', () => {
        this.pause();
        this.seek(Number(b.dataset.t));
      }),
    );

    this.progress.max = String(this.duration);
    this.progress.addEventListener('input', () => {
      this.pause();
      this.seek(Number(this.progress.value));
    });
  }

  private stepEvent(dir: 1 | -1) {
    this.pause();
    const times = this.data.events.map((e) => e.t);
    const eps = 1e-3;
    const target =
      dir > 0 ? times.find((t) => t > this.t + eps) : [...times].reverse().find((t) => t < this.t - eps);
    this.seek(target ?? (dir > 0 ? this.duration : 0));
  }

  play() {
    if (this.t >= this.duration) this.seek(0);
    this.playing = true;
    this.playBtn.textContent = '⏸ Pause';
    this.playBtn.setAttribute('aria-label', 'Mettre en pause');
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.tick);
  }

  pause() {
    this.playing = false;
    this.playBtn.textContent = '▶ Lecture';
    this.playBtn.setAttribute('aria-label', 'Lancer l’animation');
    cancelAnimationFrame(this.raf);
  }

  seek(t: number) {
    this.t = Math.min(Math.max(t, 0), this.duration);
    this.endWait = 0;
    this.render();
  }

  private tick = (now: number) => {
    if (!this.playing) return;
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;

    if (this.t >= this.duration) {
      this.endWait += dt;
      if (this.endWait > LOOP_PAUSE) this.seek(0);
    } else {
      const near = this.slowmo && Math.abs(this.t - this.contact) < SLOWMO_WINDOW;
      this.t = Math.min(this.t + dt * this.speed * (near ? SLOWMO_FACTOR : 1), this.duration);
      this.render();
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private render() {
    this.scene?.update(this.t);
    this.renderUi();
  }

  private renderUi() {
    const { data, t } = this;
    const current = [...data.events].reverse().find((e) => e.t <= t + 1e-3);
    this.caption.textContent = current?.label ?? 'Prêt';
    this.captionDetail.textContent = current?.detail ?? '';
    this.eventButtons.forEach((b) =>
      b.setAttribute('aria-current', String(current !== undefined && Number(b.dataset.t) === current.t)),
    );
    this.progress.value = String(t);
  }
}

export function mountServePlayers() {
  document.querySelectorAll<HTMLElement>('[data-serve]').forEach((root) => {
    if (root.dataset.mounted) return;
    root.dataset.mounted = 'true';
    new ServePlayer(root);
  });
}
