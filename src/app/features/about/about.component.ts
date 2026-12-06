import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExpoGalleryCarouselComponent, ExpoMediaItem } from './expo-gallery-carousel.component';

export type { ExpoMediaItem };

@Component({
    selector: 'app-about',
    standalone: true,
    imports: [RouterLink, ExpoGalleryCarouselComponent],
    template: `
    <main class="expo-page" role="main">
      <!-- 1. En-tête Immersif Hero Media (ISO Référence 16 / 17: block-text-on-full-media) -->
      <section
        id="block-text-on-full-media"
        data-testid="block-text-on-full-media"
        class="block-hero-media"
        aria-label="En-tête de l'exposition"
      >
        <div class="media-wrapper">
          <picture class="hero-picture">
            <source srcset="/expo/marc-12.jpg" type="image/jpeg" />
            <img
              src="/expo/marc-12.jpg"
              alt="Scénographie et espace d'exposition Hermess avec les carrés d'art suspendus"
              class="hero-media-asset"
              fetchpriority="high"
            />
          </picture>
          <div class="overlay-gradient"></div>
        </div>

        <div class="hero-text-overlay center-text">
          <div class="text-content">
            <span class="editorial-block-intro">À Propos</span>
            <h1 class="editorial-block-title hero-title">
              <span class="hero-title-line">HERMESS</span>
              <span class="hero-title-line">FATIMA-MARWAZOUZAL</span>
            </h1>
          </div>
        </div>
      </section>

      <!-- 2. Carrousel Série Photographique Marc (ISO gallery-carousel / Swiper) -->
      <app-expo-gallery-carousel
        testId="gallery-carousel-marc"
        ariaLabel="Série photographique de l'exposition Hermess"
        trackAriaLabel="Piste des photographies de l'exposition"
        [slides]="marcSlides()"
        [enableFullscreen]="true"
      />
      <p class="carousel-photo-credit">Photos de Marc Domage</p>

      <!-- 3. Premier Bloc Éditorial (ISO block-text) -->
      <section class="block-text first-block" data-testid="block-text-intro">
        <div class="editorial-container">
          <p class="editorial-block-text">
            <em>Hermess</em> est exposé dans la Project room de la Maison du Shed, à Maromme, anciennement maison natale du Maréchal Pélissier, tristement célèbre pour l'enfumade de Dahra en Algérie.
          </p>
        </div>
      </section>

      <!-- 4. Carrousel / Slider de Médias (ISO gallery-carousel / Swiper) -->
      <app-expo-gallery-carousel
        testId="gallery-carousel"
        ariaLabel="Galerie photographique et cinémagraphes de l'exposition"
        trackAriaLabel="Piste des œuvres et archives de l'exposition"
        [slides]="slides()"
      />

      <!-- 5. Second Bloc Éditorial (ISO block-text) -->
      <section class="block-text second-block" data-testid="block-text-scenography">
        <div class="editorial-container">
          <p class="editorial-block-text">
            Ce travail s'inscrit dans la continuité du mémoire de Zouzal Fatima-Marwa, <em>Zouzal ou Zouzali, 2023</em>.
          </p>
        </div>
      </section>

      <!-- 6. Bloc Duo-Média (ISO Référence 16 / 17: block-duo-media) -->
      <section class="block-duo-media" data-testid="block-duo-media" aria-label="Perspectives et mouvement">
        <div class="duo-media-col media-left">
          <div class="media-container">
            <img
              src="/expo/bottomleft.png"
              alt="Espace scénographique et cartel mural Hermess Alger"
              class="media-asset media-image artist-portrait"
              loading="lazy"
            />
          </div>
        </div>

        <div class="duo-media-col media-right">
          <div class="media-container">
            <video
              autoplay
              muted
              [muted]="true"
              loop
              playsinline
              webkit-playsinline
              [controls]="false"
              preload="auto"
              poster="/expo/IMG_6562-poster.jpg"
              class="media-asset media-video"
              tabindex="-1"
              aria-hidden="true"
            >
              <source src="/expo/IMG_6562.mp4" type="video/mp4" />
            </video>
          </div>
        </div>
      </section>

      <!-- 7. Appel à l'action final (Bouton Hermès ISO) -->
      <section class="expo-cta-section text-center">
        <a
          routerLink="/"
          class="button button-color-primary button-radius-small button-size-medium button-variant-filled inline-flex"
        >
          <span class="button-label label-medium">EXPLORER L'UNIVERS</span>
        </a>
      </section>
    </main>
  `,
    styleUrl: './about.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class AboutComponent {
    // Série photographique marc-01 à marc-12 dans l'ordre de nommage
    readonly marcSlides = signal<ExpoMediaItem[]>(
        Array.from({ length: 12 }, (_, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            return {
                id: `marc-${num}`,
                type: 'image' as const,
                srcJpg: `/expo/marc-${num}.jpg`,
                alt: `Photographie de l'exposition Hermess (${num})`,
                caption: ''
            };
        })
    );

    // Médias de l'exposition issus de public/expo
    readonly slides = signal<ExpoMediaItem[]>([
        {
            id: 'scenographie-pavillon-nuit',
            type: 'image',
            srcJpg: '/expo/IMG_7545.jpg',
            alt: "Façade et ambiance nocturne du lieu d'exposition",
            caption: ''
        },
        {
            id: 'video-carre-mouvement',
            type: 'video',
            srcMp4: '/expo/IMG_7585.mp4',
            poster: '/expo/IMG_7585-poster.jpg',
            alt: "Détail vidéo de la soie en mouvement",
            caption: ''
        },
        {
            id: 'scenographie-perspective',
            type: 'image',
            srcJpg: '/expo/IMG_6554.jpg',
            alt: "Enfilade et suspension des carrés d'art Hermess dans l'espace",
            caption: ''
        },
        {
            id: 'scenographie-alger',
            type: 'image',
            srcJpg: '/expo/IMG_7559.jpg',
            alt: "Carré d'art Hermess Alger suspendu au cœur de la scénographie",
            caption: ''
        },
        {
            id: 'scenographie-visiteurs',
            type: 'image',
            srcJpg: '/expo/IMG_7556.jpg',
            alt: "Dialogue et regard du public face aux détails de l'œuvre",
            caption: ''
        },
        {
            id: 'scenographie-cheminee',
            type: 'image',
            srcJpg: '/expo/IMG_7578.jpg',
            alt: "Visiteurs contemplant les carrés d'art suspendus devant la cheminée",
            caption: ''
        }
    ]);
}
