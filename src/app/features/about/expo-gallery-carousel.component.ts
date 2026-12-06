import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    HostListener,
    OnDestroy,
    afterNextRender,
    computed,
    input,
    signal,
    viewChild
} from '@angular/core';
import { SvgIconComponent } from '../../shared/components/svg-icon/svg-icon.component';

export interface ExpoMediaItem {
    id: string;
    type: 'image' | 'video';
    srcJpg?: string;
    srcMp4?: string;
    srcMov?: string;
    poster?: string;
    alt: string;
    caption?: string;
}

@Component({
    selector: 'app-expo-gallery-carousel',
    standalone: true,
    imports: [SvgIconComponent],
    template: `
    <section
      class="gallery-carousel"
      [attr.data-testid]="testId()"
      aria-roledescription="carousel"
      [attr.aria-label]="ariaLabel()"
      aria-live="polite"
    >
      <div class="carousel-wrapper">
        <!-- Piste de défilement horizontal -->
        <div
          #sliderTrack
          class="swiper-track"
          (scroll)="onScroll()"
          (pointerdown)="onPointerDown($event)"
          (pointermove)="onPointerMove($event)"
          (pointerup)="onPointerUp($event)"
          (pointercancel)="onPointerCancel()"
          tabindex="0"
          role="region"
          [attr.aria-label]="trackAriaLabel()"
        >
          @for (slide of slides(); track slide.id; let idx = $index) {
            <article
              class="swiper-slide"
              [class.swiper-slide-active]="activeSlideIndex() === idx"
              role="group"
              [attr.aria-label]="(idx + 1) + ' sur ' + slides().length"
            >
              <div class="slide-media-wrapper">
                @if (slide.type === 'video') {
                  <video
                    autoplay
                    muted
                    [muted]="true"
                    loop
                    playsinline
                    webkit-playsinline
                    [controls]="false"
                    preload="auto"
                    [poster]="slide.poster"
                    class="media-asset media-video"
                    tabindex="-1"
                    aria-hidden="true"
                  >
                    <source [src]="slide.srcMp4" type="video/mp4" />
                    @if (slide.srcMov) {
                      <source [src]="slide.srcMov" type="video/quicktime" />
                    }
                  </video>
                } @else if (enableFullscreen()) {
                  <button
                    type="button"
                    class="slide-image-btn"
                    (click)="onSlideClick(slide)"
                    [attr.aria-label]="'Agrandir la vue ' + (idx + 1) + ' sur ' + slides().length"
                  >
                    <img
                      [src]="slide.srcJpg"
                      [alt]="slide.alt"
                      class="media-asset media-image"
                      loading="lazy"
                      draggable="false"
                    />
                  </button>
                } @else {
                  <img
                    [src]="slide.srcJpg"
                    [alt]="slide.alt"
                    class="media-asset media-image"
                    loading="lazy"
                    draggable="false"
                  />
                }
              </div>
            </article>
          }
        </div>

        <!-- Contrôles de navigation ISO Vue Détail Hermès -->
        <div class="navigation-controls" aria-hidden="true">
          @if (canScrollLeft()) {
            <button
              type="button"
              class="carousel-nav-btn left-control"
              (click)="scrollSlide(-1)"
              aria-label="Image précédente"
            >
              <app-svg-icon name="ng__arrow-left" size="14px" stroke="#000"></app-svg-icon>
            </button>
          }
          @if (canScrollRight()) {
            <button
              type="button"
              class="carousel-nav-btn right-control"
              (click)="scrollSlide(1)"
              aria-label="Image suivante"
            >
              <app-svg-icon name="ng__arrow-right" size="14px" stroke="#000"></app-svg-icon>
            </button>
          }
        </div>
      </div>
    </section>

    <!-- Lightbox Plein Écran ISO Hermès -->
    @if (enableFullscreen() && isZoomOpen()) {
      <div
        class="fullscreen-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Vue plein écran"
        (click)="onModalBackdropClick()"
        (pointerdown)="onModalPointerDown($event)"
        (pointerup)="onModalPointerUp($event)"
      >
        <button
          type="button"
          class="fullscreen-close-btn"
          (click)="$event.stopPropagation(); closeZoom()"
          aria-label="Fermer le plein écran"
        >
          <app-svg-icon name="ng__cross" size="20px" stroke="#000"></app-svg-icon>
        </button>

        <div class="fullscreen-image-container" (click)="$event.stopPropagation()">
          @if (currentZoomImage(); as zoomImg) {
            <img
              [src]="zoomImg.srcJpg"
              [alt]="zoomImg.alt"
              draggable="false"
            />
          }
        </div>

        @if (zoomableImages().length > 1) {
          <button
            type="button"
            class="fullscreen-nav-btn prev"
            (click)="$event.stopPropagation(); prevZoom()"
            aria-label="Image précédente"
          >
            <app-svg-icon name="ng__arrow-left" size="18px" stroke="#000"></app-svg-icon>
          </button>
          <button
            type="button"
            class="fullscreen-nav-btn next"
            (click)="$event.stopPropagation(); nextZoom()"
            aria-label="Image suivante"
          >
            <app-svg-icon name="ng__arrow-right" size="18px" stroke="#000"></app-svg-icon>
          </button>

          <div class="fullscreen-counter" (click)="$event.stopPropagation()">
            {{ zoomIndex() + 1 }} / {{ zoomableImages().length }}
          </div>
        }
      </div>
    }
  `,
    styleUrl: './expo-gallery-carousel.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExpoGalleryCarouselComponent implements OnDestroy {
    readonly slides = input.required<ExpoMediaItem[]>();
    readonly testId = input<string>('gallery-carousel');
    readonly ariaLabel = input<string>("Galerie photographique et cinémagraphes de l'exposition");
    readonly trackAriaLabel = input<string>("Piste des œuvres et archives de l'exposition");
    readonly enableFullscreen = input<boolean>(false);

    readonly sliderTrack = viewChild<ElementRef<HTMLElement>>('sliderTrack');

    // État du carrousel avec Signals
    readonly activeSlideIndex = signal(0);
    readonly canScrollLeft = signal(false);
    readonly canScrollRight = signal(true);

    // État de la modale plein écran
    readonly isZoomOpen = signal<boolean>(false);
    readonly zoomIndex = signal<number>(0);

    readonly zoomableImages = computed<ExpoMediaItem[]>(() =>
        this.slides().filter(slide => slide.type === 'image' && !!slide.srcJpg)
    );

    readonly currentZoomImage = computed<ExpoMediaItem | null>(() => {
        const list = this.zoomableImages();
        if (list.length === 0) return null;
        return list[this.zoomIndex()] || list[0];
    });

    // Gestion du pointer drag (desktop) et swipe lightbox
    private isPointerDown = false;
    private startX = 0;
    private scrollLeftStart = 0;
    private hasDragged = false;
    private modalSwipeStartX: number | null = null;
    private hasModalSwiped = false;

    constructor() {
        afterNextRender(() => {
            this.updateScrollButtons();
        });
    }

    @HostListener('window:resize')
    onWindowResize(): void {
        this.updateScrollButtons();
    }

    @HostListener('window:keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        if (!this.isZoomOpen()) return;

        if (event.key === 'Escape') {
            this.closeZoom();
        } else if (event.key === 'ArrowLeft') {
            this.prevZoom();
        } else if (event.key === 'ArrowRight') {
            this.nextZoom();
        }
    }

    ngOnDestroy(): void {
        if (this.isZoomOpen() && typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
    }

    onScroll(): void {
        this.updateScrollButtons();
    }

    updateScrollButtons(): void {
        const el = this.sliderTrack()?.nativeElement;
        if (!el) return;

        // Détection pour environnement jsdom sans moteur de layout
        if (el.scrollWidth === 0 && el.clientWidth === 0) {
            this.canScrollLeft.set(el.scrollLeft > 5);
            this.canScrollRight.set(true);
            return;
        }

        const containerRect = el.getBoundingClientRect();
        const slides = el.querySelectorAll<HTMLElement>('.swiper-slide');
        if (slides.length === 0) return;

        const firstSlide = slides[0];
        const lastSlide = slides[slides.length - 1];

        const firstRect = firstSlide.getBoundingClientRect();
        const lastRect = lastSlide.getBoundingClientRect();

        // En bout de course gauche : premier média calé ou scrollLeft très faible
        const isAtStart = firstRect.left >= containerRect.left - 4 || el.scrollLeft <= 5;
        // En bout de course droite : dernier média entièrement visible ou scrollLeft proche du max
        const isAtEnd = lastRect.right <= containerRect.right + 4 || (el.scrollLeft + el.clientWidth >= el.scrollWidth - 10);

        this.canScrollLeft.set(!isAtStart);
        this.canScrollRight.set(!isAtEnd);

        // Calcul dynamique de l'index actif
        const slideWidth = (firstSlide.offsetWidth || 340) + 2;
        const index = Math.round(el.scrollLeft / slideWidth);
        this.activeSlideIndex.set(Math.min(Math.max(0, index), this.slides().length - 1));
    }

    scrollSlide(direction: number): void {
        const el = this.sliderTrack()?.nativeElement;
        if (!el) return;

        const scrollAmount = Math.max(el.clientWidth * 0.75, 340);
        el.scrollBy({ left: direction * scrollAmount, behavior: 'smooth' });

        // Réévaluation des boutons après l'animation fluide
        setTimeout(() => this.updateScrollButtons(), 250);
        setTimeout(() => this.updateScrollButtons(), 500);
    }

    onPointerDown(event: PointerEvent): void {
        // Uniquement bouton principal souris
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        const el = this.sliderTrack()?.nativeElement;
        if (!el) return;

        this.isPointerDown = true;
        this.hasDragged = false;
        this.startX = event.pageX;
        this.scrollLeftStart = el.scrollLeft;
    }

    onPointerMove(event: PointerEvent): void {
        if (!this.isPointerDown) return;

        const el = this.sliderTrack()?.nativeElement;
        if (!el) return;

        const deltaX = event.pageX - this.startX;
        if (Math.abs(deltaX) > 6) {
            this.hasDragged = true;
            el.style.scrollBehavior = 'auto';
            el.style.scrollSnapType = 'none';
            el.scrollLeft = this.scrollLeftStart - deltaX;
            this.updateScrollButtons();
        }
    }

    onPointerUp(_event: PointerEvent): void {
        if (!this.isPointerDown) return;
        this.isPointerDown = false;
        this.resetDragStyles();
    }

    onPointerCancel(): void {
        if (!this.isPointerDown) return;
        this.isPointerDown = false;
        this.resetDragStyles();
    }

    onSlideClick(item: ExpoMediaItem): void {
        if (!this.enableFullscreen() || this.hasDragged || item.type !== 'image') return;
        const zoomIdx = this.zoomableImages().findIndex(img => img.id === item.id);
        this.openZoom(zoomIdx >= 0 ? zoomIdx : 0);
    }

    openZoom(idx: number): void {
        if (!this.enableFullscreen()) return;
        const count = this.zoomableImages().length;
        if (count === 0) return;

        const safeIdx = Math.min(Math.max(0, idx), count - 1);
        this.zoomIndex.set(safeIdx);
        this.isZoomOpen.set(true);
        if (typeof document !== 'undefined') {
            document.body.style.overflow = 'hidden';
        }
    }

    closeZoom(): void {
        this.isZoomOpen.set(false);
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
    }

    prevZoom(): void {
        const count = this.zoomableImages().length;
        if (count === 0) return;
        this.zoomIndex.update(i => (i > 0 ? i - 1 : count - 1));
    }

    nextZoom(): void {
        const count = this.zoomableImages().length;
        if (count === 0) return;
        this.zoomIndex.update(i => (i < count - 1 ? i + 1 : 0));
    }

    onModalBackdropClick(): void {
        if (this.hasModalSwiped) return;
        this.closeZoom();
    }

    onModalPointerDown(event: PointerEvent): void {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        this.modalSwipeStartX = event.clientX;
        this.hasModalSwiped = false;
    }

    onModalPointerUp(event: PointerEvent): void {
        if (this.modalSwipeStartX === null) return;
        const deltaX = event.clientX - this.modalSwipeStartX;
        this.modalSwipeStartX = null;

        if (Math.abs(deltaX) > 40) {
            this.hasModalSwiped = true;
            if (deltaX < 0) {
                this.nextZoom();
            } else {
                this.prevZoom();
            }
            setTimeout(() => {
                this.hasModalSwiped = false;
            }, 50);
        }
    }

    private resetDragStyles(): void {
        const el = this.sliderTrack()?.nativeElement;
        if (el) {
            el.style.scrollBehavior = '';
            el.style.scrollSnapType = '';
        }
        this.updateScrollButtons();

        if (this.hasDragged) {
            setTimeout(() => {
                this.hasDragged = false;
            }, 50);
        }
    }
}
