import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { AboutComponent } from './about.component';
import { ExpoGalleryCarouselComponent } from './expo-gallery-carousel.component';

describe('AboutComponent (Page À Propos ISO Hermès)', () => {
    let component: AboutComponent;
    let fixture: ComponentFixture<AboutComponent>;
    let element: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [AboutComponent],
            providers: [provideRouter([])]
        }).compileComponents();

        fixture = TestBed.createComponent(AboutComponent);
        component = fixture.componentInstance;
        element = fixture.nativeElement;
        fixture.detectChanges();
    });

    it('should create the component', () => {
        expect(component).toBeTruthy();
    });

    it('should render the hero media block (block-text-on-full-media) with marc-12 banner and title overlay', () => {
        const heroSection = element.querySelector('#block-text-on-full-media');
        expect(heroSection).not.toBeNull();

        const source = heroSection?.querySelector('picture source');
        expect(source?.getAttribute('srcset')).toBe('/expo/marc-12.jpg');

        const heroImg = heroSection?.querySelector('img.hero-media-asset');
        expect(heroImg?.getAttribute('src')).toBe('/expo/marc-12.jpg');

        const kicker = heroSection?.querySelector('.editorial-block-intro');
        expect(kicker?.textContent).toContain('À Propos');

        const heroTitle = heroSection?.querySelector('.hero-title');
        expect(heroTitle?.textContent).toContain('HERMESS');
        expect(heroTitle?.textContent).toContain('FATIMA-MARWAZOUZAL');
    });

    it('should place the marc carousel between the hero banner and the first editorial paragraph', () => {
        const main = element.querySelector('main.expo-page');
        const orderedTestIds = Array.from(main?.querySelectorAll('[data-testid]') ?? []).map(el =>
            el.getAttribute('data-testid')
        );

        expect(orderedTestIds).toEqual([
            'block-text-on-full-media',
            'gallery-carousel-marc',
            'block-text-intro',
            'gallery-carousel',
            'block-text-scenography',
            'block-duo-media'
        ]);
    });

    it('should render the marc carousel with only marc-01 to marc-12 images in naming order', () => {
        const marcCarousel = element.querySelector('[data-testid="gallery-carousel-marc"]');
        expect(marcCarousel).not.toBeNull();

        const imgs = Array.from(marcCarousel?.querySelectorAll('.swiper-slide img') ?? []);
        const expectedSrcs = Array.from({ length: 12 }, (_, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            return `/expo/marc-${num}.jpg`;
        });

        expect(imgs.map(img => img.getAttribute('src'))).toEqual(expectedSrcs);
        expect(marcCarousel?.querySelectorAll('video').length).toBe(0);
    });

    it('should render the centered "Photos de Marc Domage" credit right below the first carousel', () => {
        const marcCarouselHost = element.querySelector('[data-testid="gallery-carousel-marc"]')?.closest('app-expo-gallery-carousel');
        const nextEl = marcCarouselHost?.nextElementSibling ?? null;
        expect(nextEl).not.toBeNull();
        expect(nextEl?.classList.contains('carousel-photo-credit')).toBe(true);
        expect(nextEl?.textContent?.trim()).toBe('Photos de Marc Domage');
    });

    it('should enable clickable fullscreen zoom only on the marc carousel and not on the second carousel', () => {
        const marcCarousel = element.querySelector('[data-testid="gallery-carousel-marc"]');
        const secondCarousel = element.querySelector('[data-testid="gallery-carousel"]');

        expect(marcCarousel?.querySelectorAll('.slide-image-btn').length).toBe(12);
        expect(secondCarousel?.querySelectorAll('.slide-image-btn').length).toBe(0);

        const carouselDebugEls = fixture.debugElement.queryAll(By.directive(ExpoGalleryCarouselComponent));
        const marcCarouselCmp = carouselDebugEls[0].componentInstance as ExpoGalleryCarouselComponent;
        const secondCarouselCmp = carouselDebugEls[1].componentInstance as ExpoGalleryCarouselComponent;

        expect(marcCarouselCmp.enableFullscreen()).toBe(true);
        expect(secondCarouselCmp.enableFullscreen()).toBe(false);

        secondCarouselCmp.openZoom(0);
        fixture.detectChanges();
        expect(secondCarouselCmp.isZoomOpen()).toBe(false);
        expect(element.querySelector('.fullscreen-modal')).toBeNull();
    });

    it('should open fullscreen modal on marc slide click, navigate slides, and close cleanly', () => {
        const marcButtons = element.querySelectorAll<HTMLButtonElement>(
            '[data-testid="gallery-carousel-marc"] .slide-image-btn'
        );
        expect(marcButtons.length).toBe(12);

        // Clic sur la 3e photo (index 2 -> marc-03)
        marcButtons[2].click();
        fixture.detectChanges();

        const modal = element.querySelector('.fullscreen-modal');
        expect(modal).not.toBeNull();
        expect(document.body.style.overflow).toBe('hidden');
        expect(modal?.querySelectorAll('.fullscreen-slide').length).toBe(12);
        expect(modal?.querySelector('.fullscreen-slide-active .fullscreen-image-container img')?.getAttribute('src')).toBe('/expo/marc-03.jpg');
        expect(modal?.querySelector('.fullscreen-counter')?.textContent?.trim()).toBe('3 / 12');

        // Navigation suivante (bouton puis clavier)
        modal?.querySelector<HTMLButtonElement>('.fullscreen-nav-btn.next')?.click();
        fixture.detectChanges();
        expect(modal?.querySelector('.fullscreen-slide-active .fullscreen-image-container img')?.getAttribute('src')).toBe('/expo/marc-04.jpg');
        expect(modal?.querySelector('.fullscreen-counter')?.textContent?.trim()).toBe('4 / 12');

        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        fixture.detectChanges();
        expect(modal?.querySelector('.fullscreen-slide-active .fullscreen-image-container img')?.getAttribute('src')).toBe('/expo/marc-03.jpg');
        expect(modal?.querySelector('.fullscreen-counter')?.textContent?.trim()).toBe('3 / 12');

        // Fermeture via Escape
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        fixture.detectChanges();
        expect(element.querySelector('.fullscreen-modal')).toBeNull();
        expect(document.body.style.overflow).toBe('');
    });

    it('should not open fullscreen modal when dragging horizontally on the marc carousel', () => {
        const carouselDebugEls = fixture.debugElement.queryAll(By.directive(ExpoGalleryCarouselComponent));
        const marcCarouselCmp = carouselDebugEls[0].componentInstance as ExpoGalleryCarouselComponent;

        marcCarouselCmp.onPointerDown({ pointerType: 'mouse', button: 0, pageX: 100 } as PointerEvent);
        marcCarouselCmp.onPointerMove({ pageX: 140 } as PointerEvent);
        marcCarouselCmp.onPointerUp({} as PointerEvent);

        marcCarouselCmp.onSlideClick(component.marcSlides()[0]);
        fixture.detectChanges();

        expect(marcCarouselCmp.isZoomOpen()).toBe(false);
        expect(element.querySelector('.fullscreen-modal')).toBeNull();
    });

    it('should auto-hide fullscreen arrows after 1 second and show them again on image tap or navigation', () => {
        vi.useFakeTimers();
        try {
            const carouselDebugEls = fixture.debugElement.queryAll(By.directive(ExpoGalleryCarouselComponent));
            const marcCarouselCmp = carouselDebugEls[0].componentInstance as ExpoGalleryCarouselComponent;

            marcCarouselCmp.openZoom(0);
            fixture.detectChanges();

            const modal = element.querySelector('.fullscreen-modal');
            expect(marcCarouselCmp.areModalArrowsVisible()).toBe(true);
            expect(modal?.classList.contains('mobile-arrows-hidden')).toBe(false);

            // Avant 1 seconde, les flèches restent visibles
            vi.advanceTimersByTime(999);
            fixture.detectChanges();
            expect(marcCarouselCmp.areModalArrowsVisible()).toBe(true);

            // À 1 seconde, la classe mobile-arrows-hidden s'applique
            vi.advanceTimersByTime(1);
            fixture.detectChanges();
            expect(marcCarouselCmp.areModalArrowsVisible()).toBe(false);
            expect(modal?.classList.contains('mobile-arrows-hidden')).toBe(true);

            // Un tap sur le conteneur d'image réaffiche les flèches pour 1 seconde
            modal?.querySelector<HTMLElement>('.fullscreen-image-container')?.click();
            fixture.detectChanges();
            expect(marcCarouselCmp.areModalArrowsVisible()).toBe(true);
            expect(modal?.classList.contains('mobile-arrows-hidden')).toBe(false);

            vi.advanceTimersByTime(1000);
            fixture.detectChanges();
            expect(marcCarouselCmp.areModalArrowsVisible()).toBe(false);
            expect(modal?.classList.contains('mobile-arrows-hidden')).toBe(true);

            marcCarouselCmp.closeZoom();
            fixture.detectChanges();
        } finally {
            vi.useRealTimers();
        }
    });

    it('should update fullscreen active slide on horizontal swipe scroll and ignore touch pointer drag on inline track', () => {
        const carouselDebugEls = fixture.debugElement.queryAll(By.directive(ExpoGalleryCarouselComponent));
        const marcCarouselCmp = carouselDebugEls[0].componentInstance as ExpoGalleryCarouselComponent;

        // Sur le carrousel inline, un touch pointer ne déclenche pas de drag manuel (scroll tactile natif conservé)
        const inlineTrack = marcCarouselCmp.sliderTrack()!.nativeElement;
        inlineTrack.scrollLeft = 25;
        marcCarouselCmp.onPointerDown({ pointerType: 'touch', button: 0, pageX: 200 } as PointerEvent);
        marcCarouselCmp.onPointerMove({ pageX: 100 } as PointerEvent);
        marcCarouselCmp.onPointerUp({} as PointerEvent);
        expect(inlineTrack.scrollLeft).toBe(25);

        // Sur la piste plein écran, un scroll horizontal met à jour zoomIndex et le compteur
        marcCarouselCmp.openZoom(0);
        fixture.detectChanges();

        const modalTrackEl = marcCarouselCmp.modalTrack()!.nativeElement;
        Object.defineProperty(modalTrackEl, 'clientWidth', { configurable: true, value: 375 });
        modalTrackEl.scrollLeft = 375 * 5;
        marcCarouselCmp.onModalScroll();
        fixture.detectChanges();

        expect(marcCarouselCmp.zoomIndex()).toBe(5);
        expect(element.querySelector('.fullscreen-counter')?.textContent?.trim()).toBe('6 / 12');
        expect(
            element.querySelector('.fullscreen-slide-active .fullscreen-image-container img')?.getAttribute('src')
        ).toBe('/expo/marc-06.jpg');

        marcCarouselCmp.closeZoom();
        fixture.detectChanges();
    });

    it('should render the first editorial text block without title and with new intro text', () => {
        const introBlock = element.querySelector('[data-testid="block-text-intro"]');
        expect(introBlock).not.toBeNull();

        const title = introBlock?.querySelector('.editorial-block-title');
        expect(title).toBeNull();

        const paragraph = introBlock?.querySelector('.editorial-block-text');
        expect(paragraph?.textContent).toContain('Hermess est exposé dans la Project room de la Maison du Shed');
        expect(paragraph?.textContent).toContain("l'enfumade de Dahra en Algérie");
        expect(introBlock?.querySelector('em')?.textContent).toBe('Hermess');

        const link = introBlock?.querySelector('a.link-editorial');
        expect(link).toBeNull();
    });

    it('should render the gallery carousel with media slides without captions', () => {
        const carousel = element.querySelector('[data-testid="gallery-carousel"]');
        expect(carousel).not.toBeNull();

        const slides = carousel?.querySelectorAll('.swiper-slide');
        expect(slides?.length).toBe(6);

        const captions = carousel?.querySelectorAll('.slide-caption');
        expect(captions?.length).toBe(0);
    });

    it('should ensure all videos are configured as living images (autoplay, muted, loop, playsinline, no controls)', () => {
        const videos = element.querySelectorAll('video');
        expect(videos.length).toBeGreaterThan(0);

        videos.forEach((video: HTMLVideoElement) => {
            expect(video.autoplay).toBe(true);
            expect(video.muted || video.hasAttribute('muted')).toBeTruthy();
            expect(video.loop).toBe(true);
            expect(video.controls).toBe(false);
            expect(video.classList.contains('media-video')).toBe(true);
        });
    });

    it('should render the second editorial text block without title and with research text', () => {
        const scenographyBlock = element.querySelector('[data-testid="block-text-scenography"]');
        expect(scenographyBlock).not.toBeNull();

        const title = scenographyBlock?.querySelector('.editorial-block-title');
        expect(title).toBeNull();

        const paragraph = scenographyBlock?.querySelector('.editorial-block-text');
        expect(paragraph?.textContent).toContain("Ce travail s'inscrit dans la continuité du mémoire de Zouzal Fatima-Marwa");
        expect(scenographyBlock?.querySelector('em')?.textContent).toBe('Zouzal ou Zouzali, 2023');
    });

    it('should render the duo-media block with both media columns and no captions', () => {
        const duoBlock = element.querySelector('[data-testid="block-duo-media"]');
        expect(duoBlock).not.toBeNull();

        const columns = duoBlock?.querySelectorAll('.duo-media-col');
        expect(columns?.length).toBe(2);

        const img = duoBlock?.querySelector('.media-left img');
        expect(img).not.toBeNull();

        const video = duoBlock?.querySelector('.media-right video');
        expect(video).not.toBeNull();

        const duoCaptions = duoBlock?.querySelectorAll('.duo-caption');
        expect(duoCaptions?.length).toBe(0);
    });

    it('should render the final CTA button with label EXPLORER L\'UNIVERS pointing to gallery root', () => {
        const ctaButton = element.querySelector('.expo-cta-section a');
        expect(ctaButton).not.toBeNull();
        expect(ctaButton?.getAttribute('routerLink') || ctaButton?.getAttribute('href')).toBe('/');
        expect(ctaButton?.textContent).toContain("EXPLORER L'UNIVERS");
    });

    it('should render independent navigation controls for both carousels and support scrollSlide helper', () => {
        const carouselDebugEls = fixture.debugElement.queryAll(By.directive(ExpoGalleryCarouselComponent));
        expect(carouselDebugEls.length).toBe(2);

        carouselDebugEls.forEach(debugEl => {
            const carouselCmp = debugEl.componentInstance as ExpoGalleryCarouselComponent;
            const hostEl = debugEl.nativeElement as HTMLElement;

            const navControls = hostEl.querySelector('.navigation-controls');
            expect(navControls).not.toBeNull();

            const rightBtn = hostEl.querySelector('.carousel-nav-btn.right-control');
            expect(rightBtn).not.toBeNull();

            const track = carouselCmp.sliderTrack()?.nativeElement;
            expect(track).toBeDefined();

            carouselCmp.onScroll();
            expect(carouselCmp.canScrollLeft()).toBe(false);

            const scrollSpy = vi.fn();
            (track as HTMLElement & { scrollBy: (options: ScrollToOptions) => void }).scrollBy = scrollSpy;
            carouselCmp.scrollSlide(1);
            expect(scrollSpy).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
        });
    });
});
