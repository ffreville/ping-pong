import {
  ballAt,
  contactTime,
  racketAt,
  racketNormal,
  sampleBall,
  totalDuration,
  type ServeAnimationData,
  type Vec3,
} from './serve-engine';

const SVG_NS = 'http://www.w3.org/2000/svg';
const BLADE = 16; // largeur d'une raquette, en cm
const LOOP_PAUSE = 0.9; // secondes réelles entre deux boucles

type View = 'side' | 'top';

/** Projection d'un point 3D dans chaque vue (unités SVG = cm). */
const project: Record<View, (p: Vec3) => [number, number]> = {
  side: (p) => [p.x, -p.z],
  top: (p) => [p.x, -p.y],
};

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number> = {}) {
  const node = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  return node;
}

function pathOf(points: Vec3[], view: View): string {
  return points
    .map((p, i) => {
      const [x, y] = project[view](p);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

interface ViewLayer {
  svg: SVGSVGElement;
  traveled: SVGPathElement;
  bounces: SVGGElement;
  racket: SVGLineElement;
  ball: SVGGElement;
  ballBody: SVGCircleElement;
  seam: SVGLineElement;
}

export class ServePlayer {
  private data: ServeAnimationData;
  private duration: number;
  private contact: number;
  private t = 0;
  private speed = 0.5;
  private playing = false;
  private last = 0;
  private endWait = 0;
  private spinAngle = { side: 0, top: 0 };
  private layers: Record<View, ViewLayer>;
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

    this.layers = {
      side: this.buildLayer(q('[data-view="side"]'), 'side'),
      top: this.buildLayer(q('[data-view="top"]'), 'top'),
    };

    this.bindControls();
    this.render();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting && !this.playing && this.t === 0) this.play();
            if (!e.isIntersecting && this.playing) this.pause();
          }
        },
        { threshold: 0.4 },
      );
      io.observe(root);
    }
  }

  /** Ajoute dans une vue la trajectoire fantôme, la trace, la raquette et la balle. */
  private buildLayer(svg: SVGSVGElement, view: View): ViewLayer {
    const layer = el('g');

    if (view === 'top') {
      const { x, y } = this.data.player;
      const player = el('g', { class: 'player', transform: `translate(${x} ${-y})` });
      player.append(
        el('ellipse', { cx: 0, cy: 0, rx: 12, ry: 26 }),
        el('circle', { cx: 0, cy: 0, r: 9, class: 'player-head' }),
      );
      layer.append(player);
    }

    const ghost = el('path', {
      class: 'ghost',
      d: pathOf(sampleBall(this.data.ball, this.contact, this.data.ball.at(-1)!.t), view),
    });
    const toss = el('path', {
      class: 'ghost ghost-toss',
      d: pathOf(sampleBall(this.data.ball, 0, this.contact), view),
    });
    const traveled = el('path', { class: 'traveled' });
    const bounces = el('g', { class: 'bounces' });
    const racket = el('line', { class: 'racket' });

    const r = view === 'side' ? 3 : 3.5;
    const ball = el('g', { class: 'ball' });
    const ballBody = el('circle', { r });
    const seam = el('line', { x1: -r, y1: 0, x2: r, y2: 0, class: 'seam' });
    ball.append(ballBody, seam);

    layer.append(toss, ghost, traveled, bounces, racket, ball);
    svg.append(layer);
    return { svg, traveled, bounces, racket, ball, ballBody, seam };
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
    // angle de rotation cohérent avec la position, pour un rendu stable en pas-à-pas
    const spun = Math.max(this.t - this.contact, 0);
    this.spinAngle.side = this.data.spin.top * spun * 1400;
    this.spinAngle.top = -this.data.spin.side * spun * 1400;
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
      const step = dt * this.speed;
      this.t = Math.min(this.t + step, this.duration);
      if (this.t > this.contact) {
        this.spinAngle.side += this.data.spin.top * step * 1400;
        this.spinAngle.top += -this.data.spin.side * step * 1400;
      }
      this.render();
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private render() {
    const { data, t } = this;
    const ball = ballAt(data.ball, t);
    const racket = racketAt(data.racket, t);
    const lastBallT = data.ball.at(-1)!.t;

    for (const view of ['side', 'top'] as View[]) {
      const L = this.layers[view];

      // balle
      if (ball && t <= lastBallT) {
        const [bx, by] = project[view](ball);
        const angle = view === 'side' ? this.spinAngle.side : this.spinAngle.top;
        const scale = view === 'top' ? 1 + Math.max(ball.z, 0) * 0.012 : 1;
        L.ball.setAttribute('transform', `translate(${bx} ${by}) rotate(${angle}) scale(${scale})`);
        L.ball.style.opacity = '1';
      } else {
        L.ball.style.opacity = '0';
      }

      // trace parcourue depuis le contact
      L.traveled.setAttribute(
        'd',
        t > this.contact ? pathOf(sampleBall(data.ball, this.contact, Math.min(t, lastBallT)), view) : '',
      );

      // rebonds déjà passés
      L.bounces.replaceChildren();
      let n = 0;
      for (const p of data.ball) {
        if (!p.bounce) continue;
        n++;
        if (p.t > t) continue;
        const [x, y] = project[view](p);
        const g = el('g', { transform: `translate(${x} ${y})` });
        g.append(el('circle', { r: view === 'top' ? 6 : 4 }));
        if (view === 'top') {
          const label = el('text', { y: 2.2, 'text-anchor': 'middle' });
          label.textContent = String(n);
          g.append(label);
        }
        L.bounces.append(g);
      }

      // raquette : segment perpendiculaire à la normale projetée
      if (racket) {
        const nrm = racketNormal(racket);
        const [nx, ny] = view === 'side' ? [nrm.x, -nrm.z] : [nrm.x, -nrm.y];
        let dx = -ny;
        let dy = nx;
        const len = Math.hypot(dx, dy);
        if (len < 0.15) {
          dx = view === 'side' ? 1 : 0;
          dy = view === 'side' ? 0 : 1;
        } else {
          dx /= len;
          dy /= len;
        }
        const [cx, cy] = project[view](racket);
        const h = BLADE / 2;
        L.racket.setAttribute('x1', String(cx - dx * h));
        L.racket.setAttribute('y1', String(cy - dy * h));
        L.racket.setAttribute('x2', String(cx + dx * h));
        L.racket.setAttribute('y2', String(cy + dy * h));
      }
    }

    // légende de l'étape en cours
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
