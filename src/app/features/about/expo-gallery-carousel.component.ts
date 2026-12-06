import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    HostListener,
    OnDestroy,
    afterNextRender,
    computed,
    effect,
    input,
    signal,
    untracked,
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
        [class.mobile-arrows-hidden]="!areModalArrowsVisible()"
        role="dialog"
        aria-modal="true"
        aria-label="Vue plein écran"
      >
        <button
          type="button"
          class="fullscreen-close-btn"
          (click)="$event.stopPropagation(); closeZoom()"
          aria-label="Fermer le plein écran"
        >
          <app-svg-icon name="ng__cross" size="20px" stroke="#000"></app-svg-icon>
        </button>

        <div
          #modalTrack
          class="fullscreen-slider-track"
          (scroll)="onModalScroll()"
          (pointerdown)="onModalTrackPointerDown($event)"
          (pointermove)="onModalTrackPointerMove($event)"
          (pointerup)="onModalTrackPointerUp()"
          (pointercancel)="onModalTrackPointerUp()"
        >
          @for (zoomImg of zoomableImages(); track zoomImg.id; let zIdx = $index) {
            <div
              class="fullscreen-slide"
              [class.fullscreen-slide-active]="zoomIndex() === zIdx"
              (click)="onModalSlideBackdropClick()"
            >
              <div class="fullscreen-image-container" (click)="onModalImageTap($event)">
                <img
                  [src]="zoomImg.srcJpg"
                  [alt]="zoomImg.alt"
                  draggable="false"
                />
              </div>
            </div>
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
    readonly modalTrack = viewChild<ElementRef<HTMLElement>>('modalTrack');

    // État du carrousel avec Signals
    readonly activeSlideIndex = signal(0);
    readonly canScrollLeft = signal(false);
    readonly canScrollRight = signal(true);

    // État de la modale plein écran
    readonly isZoomOpen = signal<boolean>(false);
    readonly zoomIndex = signal<number>(0);
    readonly areModalArrowsVisible = signal<boolean>(true);

    readonly zoomableImages = computed<ExpoMediaItem[]>(() =>
        this.slides().filter(slide => slide.type === 'image' && !!slide.srcJpg)
    );

    readonly currentZoomImage = computed<ExpoMediaItem | null>(() => {
        const list = this.zoomableImages();
        if (list.length === 0) return null;
        return list[this.zoomIndex()] || list[0];
    });

    // Gestion du pointer drag souris (desktop)
    private isPointerDown = false;
    private startX = 0;
    private scrollLeftStart = 0;
    private hasDragged = false;

    // Gestion du drag souris dans la modale plein écran + timers
    private isModalPointerDown = false;
    private modalDragStartX = 0;
    private modalScrollLeftStart = 0;
    private hasModalDragged = false;
    private isProgrammaticModalScroll = false;
    private programmaticScrollTimer: ReturnType<typeof setTimeout> | null = null;
    private modalArrowsTimer: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        afterNextRender(() => {
            this.updateScrollButtons();
        });

        effect(() => {
            const trackEl = this.modalTrack()?.nativeElement;
            if (!trackEl) return;

            const targetIdx = untracked(() => this.zoomIndex());
            this.scrollModalToIndex(targetIdx, 'instant');
        });
    }

    @HostListener('window:resize')
    onWindowResize(): void {
        this.updateScrollButtons();
        if (this.isZoomOpen()) {
            this.scrollModalToIndex(this.zoomIndex(), 'instant');
        }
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
        this.clearModalArrowsTimer();
        this.clearProgrammaticScrollTimer();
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
        // Uniquement drag souris (le tactile utilise le scroll natif horizontal du navigateur)
        if (event.pointerType !== 'mouse' || event.button !== 0) return;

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
        this.showModalArrowsTemporarily();
        if (typeof document !== 'undefined') {
            document.body.style.overflow = 'hidden';
        }
    }

    closeZoom(): void {
        this.clearModalArrowsTimer();
        this.clearProgrammaticScrollTimer();
        this.isProgrammaticModalScroll = false;
        this.isZoomOpen.set(false);
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
    }

    prevZoom(): void {
        const count = this.zoomableImages().length;
        if (count === 0) return;
        const nextIdx = this.zoomIndex() > 0 ? this.zoomIndex() - 1 : count - 1;
        this.zoomIndex.set(nextIdx);
        this.scrollModalToIndex(nextIdx, nextIdx === count - 1 ? 'instant' : 'smooth');
        this.showModalArrowsTemporarily();
    }

    nextZoom(): void {
        const count = this.zoomableImages().length;
        if (count === 0) return;
        const nextIdx = this.zoomIndex() < count - 1 ? this.zoomIndex() + 1 : 0;
        this.zoomIndex.set(nextIdx);
        this.scrollModalToIndex(nextIdx, nextIdx === 0 ? 'instant' : 'smooth');
        this.showModalArrowsTemporarily();
    }

    onModalScroll(): void {
        if (this.isProgrammaticModalScroll) return;

        const el = this.modalTrack()?.nativeElement;
        if (!el || el.clientWidth === 0) return;

        const idx = Math.round(el.scrollLeft / el.clientWidth);
        const clamped = Math.min(Math.max(0, idx), this.zoomableImages().length - 1);
        if (this.zoomIndex() !== clamped) {
            this.zoomIndex.set(clamped);
        }
    }

    onModalImageTap(event: Event): void {
        event.stopPropagation();
        if (this.hasModalDragged) return;
        this.showModalArrowsTemporarily();
    }

    onModalSlideBackdropClick(): void {
        if (this.hasModalDragged) return;
        this.closeZoom();
    }

    onModalTrackPointerDown(event: PointerEvent): void {
        // Uniquement drag souris (sur tactile, le scroll-snap natif gère le glissement au doigt)
        if (event.pointerType !== 'mouse' || event.button !== 0) return;

        const el = this.modalTrack()?.nativeElement;
        if (!el) return;

        this.isModalPointerDown = true;
        this.hasModalDragged = false;
        this.modalDragStartX = event.clientX;
        this.modalScrollLeftStart = el.scrollLeft;
    }

    onModalTrackPointerMove(event: PointerEvent): void {
        if (!this.isModalPointerDown) return;

        const el = this.modalTrack()?.nativeElement;
        if (!el) return;

        const deltaX = event.clientX - this.modalDragStartX;
        if (Math.abs(deltaX) > 6) {
            this.hasModalDragged = true;
            el.style.scrollBehavior = 'auto';
            el.style.scrollSnapType = 'none';
            el.scrollLeft = this.modalScrollLeftStart - deltaX;
        }
    }

    onModalTrackPointerUp(): void {
        if (!this.isModalPointerDown) return;
        this.isModalPointerDown = false;

        const el = this.modalTrack()?.nativeElement;
        if (el) {
            el.style.scrollBehavior = '';
            el.style.scrollSnapType = '';
            if (this.hasModalDragged && el.clientWidth > 0) {
                const targetIdx = Math.min(
                    Math.max(0, Math.round(el.scrollLeft / el.clientWidth)),
                    this.zoomableImages().length - 1
                );
                this.zoomIndex.set(targetIdx);
                this.scrollModalToIndex(targetIdx, 'smooth');
            }
        }

        if (this.hasModalDragged) {
            setTimeout(() => {
                this.hasModalDragged = false;
            }, 50);
        }
    }

    showModalArrowsTemporarily(): void {
        this.clearModalArrowsTimer();
        this.areModalArrowsVisible.set(true);
        this.modalArrowsTimer = setTimeout(() => {
            this.areModalArrowsVisible.set(false);
            this.modalArrowsTimer = null;
        }, 1000);
    }

    private scrollModalToIndex(idx: number, behavior: ScrollBehavior): void {
        const el = this.modalTrack()?.nativeElement;
        if (!el || el.clientWidth === 0) return;

        const targetLeft = idx * el.clientWidth;
        if (behavior === 'instant') {
            el.style.scrollBehavior = 'auto';
            el.scrollLeft = targetLeft;
            el.style.scrollBehavior = '';
            return;
        }

        this.isProgrammaticModalScroll = true;
        if (typeof el.scrollTo === 'function') {
            el.scrollTo({ left: targetLeft, behavior: 'smooth' });
        } else {
            el.scrollLeft = targetLeft;
        }
        this.clearProgrammaticScrollTimer();
        this.programmaticScrollTimer = setTimeout(() => {
            this.isProgrammaticModalScroll = false;
            this.programmaticScrollTimer = null;
        }, 450);
    }

    private clearModalArrowsTimer(): void {
        if (this.modalArrowsTimer !== null) {
            clearTimeout(this.modalArrowsTimer);
            this.modalArrowsTimer = null;
        }
    }

    private clearProgrammaticScrollTimer(): void {
        if (this.programmaticScrollTimer !== null) {
            clearTimeout(this.programmaticScrollTimer);
            this.programmaticScrollTimer = null;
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
