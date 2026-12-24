import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Button, Modal, Paper, ScrollArea, Text, Textarea, TextInput, Title, UnstyledButton } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import BrokerInquiry from './BrokerInquiry.jsx';
import { contactEmail, contactPhone, inquiryLimits, sendInquiry, validateInquiry } from './inquiry.js';
import styles from './App.module.css';

const SitePlan = lazy(() => import('../SitePlan/SitePlan.jsx'));

const publicBase = import.meta.env.BASE_URL;
const actionRadius = 999;
const cookieChoiceKey = 'shores-cookie-choice';
const cookieNotice = 'Google Maps powers our location map and may use cookies when it loads. The map remains available without accepting cookies on this site.';

function readCookieChoice() {
  try {
    const choice = window.localStorage.getItem(cookieChoiceKey);
    return ['accepted', 'rejected', 'acknowledged'].includes(choice) ? choice : null;
  } catch {
    return null;
  }
}
const outlinedActionOnDark = () => ({
  root: {
    '--button-bg': 'rgb(15 32 52 / 35%)',
    '--button-hover': 'rgb(15 32 52 / 68%)',
    '--button-bd': '1px solid rgb(255 255 255 / 72%)',
    '--button-color': 'white',
    '--button-hover-color': 'white',
  },
});

const pages = [
  {
    id: 'home', label: 'Home', title: 'The Shores at Lake Isle | Recreational Lots near Edmonton',
    description: 'Explore bareland recreational lots near Edmonton at The Shores on Isle Lake, Alberta. View Phase 1A, discover the community vision and inquire about lots.',
  },
  {
    id: 'lots', label: 'Explore Lots', title: 'Explore Phase 1A Lots | The Shores at Lake Isle',
    description: 'Explore the interactive Phase 1A site plan at The Shores on Isle Lake, Alberta. View individual lot dimensions, sold status and inquiry options.',
  },
  {
    id: 'contact', label: 'Contact Us', title: 'Lot Inquiries | Contact The Shores at Lake Isle',
    description: 'Ask about bareland recreational lots at The Shores on Isle Lake, Alberta, or get information about planning a visit.',
  },
];

const overviewHash = '#/home/overview';
const siteMapPin = encodeURIComponent('53.6549,-114.6881');
const siteMapEmbed = `https://maps.google.com/maps?q=${siteMapPin}&z=15&t=h&output=embed`;
const siteMapLink = `https://www.google.com/maps/search/?api=1&query=${siteMapPin}`;

function goToVision() {
  const overview = document.getElementById('project-overview');
  overview?.focus({ preventScroll: true });
  overview?.scrollIntoView();
}

function getPage(hash) {
  const [path] = hash.split('?');
  return pages.find(({ id }) => path === `#/${id}`)?.id ?? 'home';
}

function PhotoPreview({ photo, children, fullScreen = false, ...modalProps }) {
  return (
    <Modal
      title="Photo preview"
      size="75rem"
      centered
      fullScreen={fullScreen}
      classNames={fullScreen ? { content: styles.fullScreenPhotoContent, body: styles.fullScreenPhotoBody } : undefined}
      closeButtonProps={{ 'aria-label': 'Close photo preview' }}
      {...modalProps}
    >
      <img
        className={[styles.previewPhoto, fullScreen && styles.fullScreenPhoto].filter(Boolean).join(' ')}
        src={`${publicBase}images/${photo.image}-1280.jpg`}
        width="1280"
        height={photo.height ?? 720}
        alt={photo.alt}
      />
      {children}
    </Modal>
  );
}

function SitePhoto({ image, alt, concept = false, height = 720, onView, fullScreen = false, className, sizes }) {
  const [opened, setOpened] = useState(false);

  return (
    <div className={[styles.photo, className].filter(Boolean).join(' ')}>
      <button
        type="button"
        className={styles.photoButton}
        aria-label={`View photo: ${alt}`}
        aria-haspopup="dialog"
        onClick={onView ?? (() => setOpened(true))}
      >
        <img
          src={`${publicBase}images/${image}-640.jpg`}
          srcSet={`${publicBase}images/${image}-640.jpg 640w, ${publicBase}images/${image}-1280.jpg 1280w`}
          sizes={sizes ?? (onView
            ? '(max-width: 42rem) calc(100vw - 2.5rem), (max-width: 76rem) 32vw, 24rem'
            : '(max-width: 42rem) calc(100vw - 2.5rem), (max-width: 76rem) 48vw, 36rem')}
          width="1280"
          height={height}
          loading="lazy"
          alt={alt}
        />
        {concept && (
          <span className={styles.conceptCaption}>
            <span>Concept rendering</span>
          </span>
        )}
        <span className={styles.photoAction} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" />
          </svg>
        </span>
      </button>
      {!onView && (
        <PhotoPreview photo={{ image, height, alt }} opened={opened} onClose={() => setOpened(false)} fullScreen={fullScreen} />
      )}
    </div>
  );
}

const sitePhotos = [
  { image: 'lake-isle-area', alt: 'Aerial view showing Lake Isle, open fields, and a nearby road' },
  { image: 'site-work', alt: 'Aerial view of earthworks and construction equipment near Lake Isle' },
  { image: 'lake-isle-site-sunset', alt: 'Homes and marked ground near Lake Isle at sunset', height: 960 },
];

const plannedAmenities = [
  {
    image: 'vision-clubhouse', height: 604,
    alt: 'Concept rendering of people gathering outside a clubhouse',
    title: 'A place to unwind',
    description: 'The resort clubhouse concept includes an indoor pool, hot tub and fitness lounge. Imagine relaxing after a day on the lake or catching up with neighbours.',
  },
  {
    image: 'vision-waterfront', height: 604,
    alt: 'Concept rendering of a boat launch and gathering area by the lake',
    title: 'More time by the water',
    description: 'A sandy beach, docks and community fire pits are envisioned for sunny afternoons on the water and memorable evenings along the shore.',
  },
  {
    image: 'vision-pond-trail', height: 604,
    alt: 'Concept rendering of a path curving around the pond',
    title: 'Nature at your doorstep',
    description: 'From peaceful morning walks to family adventures, the planned lakeside linear park and interconnected trails would wind around ponds and through treed reserves.',
  },
  {
    image: 'vision-loop-roads',
    alt: 'Concept rendering of homes beside curving roads near Lake Isle',
    title: 'A retreat for every season',
    description: 'The long-term community concept includes a gated entrance, paved roads and four-season utilities, with a vision of lakeside living that extends beyond summer.',
  },
];

const projectFacts = [
  { value: '77', label: 'Bareland units in Phase 1A' },
  { value: '200+', label: 'Additional approved bareland units in future phases' },
  { value: '58.6 acres', label: 'Mainland site area' },
  { value: '36%+', label: 'Conservation & park reserve' },
  { value: '45–55 min', label: 'Estimated drive west of Edmonton' },
];

function SiteGallery() {
  const strip = useRef(null);
  const viewport = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const [opened, setOpened] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);

  useEffect(() => {
    const gallery = viewport.current;
    function updateEdges() {
      const remaining = gallery.scrollWidth - gallery.clientWidth - gallery.scrollLeft;
      setEdges({ start: gallery.scrollLeft < 2, end: remaining < 2 });
    }
    const observer = new ResizeObserver(updateEdges);
    observer.observe(gallery);
    gallery.addEventListener('scroll', updateEdges, { passive: true });
    updateEdges();
    return () => {
      observer.disconnect();
      gallery.removeEventListener('scroll', updateEdges);
    };
  }, []);

  function moveGallery(direction) {
    const gallery = strip.current;
    const gap = Number.parseFloat(getComputedStyle(gallery).columnGap);
    const step = gallery.firstElementChild.getBoundingClientRect().width + gap;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    viewport.current.scrollBy({ left: step * direction, behavior: reducedMotion ? 'instant' : 'smooth' });
  }

  function movePreview(direction) {
    setPhotoIndex((index) => (index + direction + sitePhotos.length) % sitePhotos.length);
  }

  function handlePreviewKey(event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      movePreview(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  return (
    <section className={styles.sitePhotos} aria-labelledby="photos-heading">
      <div className={styles.galleryHeading}>
        <Title order={2} id="photos-heading">A closer look at the site</Title>
        {(!edges.start || !edges.end) && (
          <div className={styles.galleryControls}>
            <Button variant="default" aria-label="Previous photos" aria-controls="site-gallery" disabled={edges.start} onClick={() => moveGallery(-1)}>←</Button>
            <Button variant="default" aria-label="Next photos" aria-controls="site-gallery" disabled={edges.end} onClick={() => moveGallery(1)}>→</Button>
          </div>
        )}
      </div>
      <ScrollArea
        id="site-gallery"
        viewportRef={viewport}
        scrollbars="x"
        type="auto"
        scrollbarSize={7}
        offsetScrollbars="present"
        classNames={{ viewport: styles.photoViewport, content: styles.photoScrollContent }}
      >
        <div className={styles.photoStrip} ref={strip}>
          {sitePhotos.map((photo, index) => (
            <SitePhoto key={photo.image} {...photo} onView={() => {
              setPhotoIndex(index);
              setOpened(true);
            }} />
          ))}
        </div>
      </ScrollArea>
      <PhotoPreview
        photo={sitePhotos[photoIndex]}
        opened={opened}
        onClose={() => setOpened(false)}
        onKeyDown={handlePreviewKey}
      >
        <div className={styles.previewControls}>
          <Button variant="default" onClick={() => movePreview(-1)}>Previous</Button>
          <Text size="sm" role="status">
            {photoIndex + 1} of {sitePhotos.length}
          </Text>
          <Button variant="default" onClick={() => movePreview(1)}>Next</Button>
        </div>
      </PhotoPreview>
    </section>
  );
}

function useVisibleVideo() {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)', false, { getInitialValueInEffect: false });
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    let fullyVisible = false;
    let visitorPaused = false;
    let visibilityPause = false;
    let disposed = false;
    let playPending = false;

    const isInViewport = () => {
      const bounds = video.getBoundingClientRect();
      return bounds.width > 0 && bounds.height > 0 && bounds.top >= 0 && bounds.left >= 0
        && bounds.bottom <= window.innerHeight && bounds.right <= window.innerWidth;
    };

    const pauseForVisibility = () => {
      if (!video.paused) {
        visibilityPause = true;
        video.pause();
      }
    };
    const canAutoPlay = () => !disposed && fullyVisible && isInViewport() && !document.hidden
      && !reduceMotion && !visitorPaused && !video.ended;
    const startPlayback = async () => {
      if (playPending) return;
      playPending = true;
      try {
        await video.play();
      } catch (error) {
        // Retry only permission denials, while this video is still eligible.
        if (error.name === 'NotAllowedError' && !video.muted && canAutoPlay()) {
          video.muted = true;
          try { await video.play(); } catch { /* Native Play remains available. */ }
        }
      } finally {
        playPending = false;
      }
    };
    const updatePlayback = () => {
      if (!fullyVisible || !isInViewport() || document.hidden) {
        pauseForVisibility();
      } else if (canAutoPlay() && video.paused) {
        startPlayback();
      }
    };
    const onPlay = () => {
      if (!fullyVisible || !isInViewport() || document.hidden) pauseForVisibility();
      else visitorPaused = false;
    };
    const onPause = () => {
      if (visibilityPause) visibilityPause = false;
      else if (fullyVisible && !document.hidden) visitorPaused = true;
    };
    const checkViewport = () => {
      fullyVisible = isInViewport();
      updatePlayback();
    };
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      fullyVisible = entry.isIntersecting && entry.intersectionRatio === 1;
      updatePlayback();
    }, { threshold: [0, 1] }) : null;

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    document.addEventListener('visibilitychange', updatePlayback);
    if (observer) observer.observe(video);
    else {
      window.addEventListener('scroll', checkViewport, { passive: true });
      window.addEventListener('resize', checkViewport);
      checkViewport();
    }
    return () => {
      disposed = true;
      observer?.disconnect();
      window.removeEventListener('scroll', checkViewport);
      window.removeEventListener('resize', checkViewport);
      document.removeEventListener('visibilitychange', updatePlayback);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.pause();
    };
  }, [reduceMotion]);

  return { videoRef, reduceMotion };
}

function Home() {
  const { videoRef: teaserRef, reduceMotion } = useVisibleVideo();
  const factsRef = useRef(null);
  const [factsVisible, setFactsVisible] = useState(false);

  useEffect(() => {
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.2) return;
      setFactsVisible(true);
      observer.disconnect();
    }, { threshold: 0.2 });

    observer.observe(factsRef.current);
    return () => observer.disconnect();
  }, [reduceMotion]);

  return (
    <>
      <div className={styles.homeOpening}>
        <section className={styles.hero} aria-labelledby="home-title">
          <img className={styles.heroImage} src={`${publicBase}lake-isle.jpg`} alt="" fetchPriority="high" />
          <div className={styles.container}>
            <div className={styles.heroCopy}>
              <Title order={1} id="home-title">Lake life, closer to home</Title>
              <Text className={styles.lead}>
                Discover bareland recreational lots on Isle Lake’s north shore, now preselling in Phase 1A.
                A community by Richland Developments, with future phases extending east and south.
              </Text>
            </div>
            <div className={styles.heroActions}>
              <Button component="a" href="#/lots" size="xl" radius={actionRadius} className={styles.primaryAction}>
                Find your lot
              </Button>
              <Button
                component="a"
                href={overviewHash}
                variant="default"
                size="xl"
                radius={actionRadius}
                vars={outlinedActionOnDark}
                onClick={() => {
                  if (window.location.hash === overviewHash) goToVision();
                }}
              >
                See the vision
              </Button>
            </div>
          </div>
        </section>
        <section className={styles.atAGlance} aria-labelledby="project-facts">
          <div className={`${styles.container} ${styles.factLayout}`}>
            <Title order={2} id="project-facts">The Shores at a glance</Title>
            <dl ref={factsRef} className={styles.facts} data-visible={factsVisible || undefined}>
              {projectFacts.map(({ value, label }, index) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd><span className={styles.factValue} style={{ '--fact-index': index }}>{value}</span></dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
      <div className={`${styles.container} ${styles.lakeLifeSection}`}>
        <Paper component="section" aria-labelledby="lake-life-heading" className={styles.lakeLife} display="grid" radius="1.5rem" withBorder>
          <SitePhoto
            image="lake-isle-area"
            fullScreen
            className={styles.lakeLifePhoto}
            sizes="(max-width: 47.99rem) calc(100vw - 2.5rem), (max-width: 76rem) 55vw, 40rem"
            alt="Aerial view of Isle Lake, The Shores development and the highway beside it"
          />
          <div className={styles.lakeLifeCopy}>
            <Title order={2} id="lake-life-heading">A weekend escape</Title>
            <Text className={styles.lead}>
              About 45–55 minutes west of Edmonton, The Shores is set in Lac Ste. Anne County, with access via Highways 16 and 633.
            </Text>
            <Text className={styles.lead}>
              Imagine mornings by the water, summer afternoons boating and fishing on the 23 km² lake, and evenings spent together outdoors.
            </Text>
          </div>
        </Paper>
      </div>
      <section className={styles.overview} id="project-overview" tabIndex={-1} aria-labelledby="overview-heading">
        <div className={styles.container}>
          <div className={styles.visionIntro}>
            <Title order={2} id="overview-heading">The long-term vision</Title>
            <Text className={styles.lead}>
              The next phases are planned to bring neighbours together with amenity areas, recreational facilities,
              a lakeside linear park and interconnected walking trails winding around ponds and through treed reserves.
            </Text>
          </div>
          <figure className={styles.overviewMedia}>
            <video
              ref={teaserRef}
              className={styles.siteVideo}
              aria-label="The Shores at Lake Isle teaser"
              aria-describedby="overview-caption"
              controls
              playsInline
              preload={reduceMotion ? 'none' : 'metadata'}
              poster={`${publicBase}images/the-shores-teaser-poster.jpg`}
              width="1280"
              height="720"
            >
              <source src={`${publicBase}videos/the-shores-teaser.mp4`} type="video/mp4" />
              <a href={`${publicBase}videos/the-shores-teaser.mp4`}>Open the teaser video</a>
            </video>
            <Text component="figcaption" id="overview-caption" size="sm">
              Includes artist’s renderings of the planned community.
            </Text>
          </figure>
          <section className={styles.amenities} aria-labelledby="amenities-heading">
            <div className={styles.visionIntro}>
              <Title order={2} id="amenities-heading">Planned amenities</Title>
              <Text className={styles.lead}>
                Discover a vision for life at The Shores, where recreation, nature and time together are part of the everyday experience.
              </Text>
            </div>
            <div className={styles.visionGrid}>
              {plannedAmenities.map(({ title, description, ...photo }) => (
                <article key={photo.image} className={styles.amenity}>
                  <SitePhoto {...photo} concept />
                  <div className={styles.amenityCopy}>
                    <Title order={3}>{title}</Title>
                    <Text>{description}</Text>
                  </div>
                </article>
              ))}
            </div>
            <Text size="sm" className={styles.amenitiesNote}>
              Artist’s renderings illustrate the long-term vision. Specific amenities, access and timing are subject to final plans.
            </Text>
          </section>
        </div>
      </section>
      <div className={`${styles.container} ${styles.homeDetails}`}>
        <Paper
          component="section"
          aria-labelledby="home-phase"
          className={styles.homeDetail}
          display="grid"
          bg="var(--navy-panel)"
          radius="1.5rem"
          withBorder
        >
          <img
            src={`${publicBase}images/lake-isle-shoreline-640.jpg`}
            srcSet={`${publicBase}images/lake-isle-shoreline-640.jpg 640w, ${publicBase}images/lake-isle-shoreline-1280.jpg 1280w`}
            sizes="(max-width: 47.99rem) calc(100vw - 2.5rem), (max-width: 76rem) 48vw, 36rem"
            loading="lazy"
            alt="Aerial view of the development and Lake Isle"
          />
          <div className={styles.homeDetailCopy}>
            <Title order={2} id="home-phase">Exclusive value for early buyers</Title>
            <Text className={styles.lead}>Presale pricing is 30% below appraised value. Explore Phase 1A and discover a lot that suits your lake-life plans.</Text>
            <Button component="a" href="#/lots" size="md" radius={actionRadius} className={styles.primaryAction}>
              View presale lots
            </Button>
          </div>
        </Paper>
        <Paper
          component="section"
          aria-labelledby="home-visit"
          className={styles.homeDetail}
          display="grid"
          bg="var(--navy-panel)"
          radius="1.5rem"
          withBorder
        >
          <img
            src={`${publicBase}images/lake-isle-sunset-640.jpg`}
            srcSet={`${publicBase}images/lake-isle-sunset-640.jpg 640w, ${publicBase}images/lake-isle-sunset-1280.jpg 1280w`}
            sizes="(max-width: 47.99rem) calc(100vw - 2.5rem), (max-width: 76rem) 48vw, 36rem"
            loading="lazy"
            alt="Sunset over Lake Isle"
          />
          <div className={styles.homeDetailCopy}>
            <Title order={2} id="home-visit">Take the next step</Title>
            <Text className={styles.lead}>Ask about current lot availability, presale pricing or a visit to The Shores. Discover which lot could be right for you.</Text>
            <Button component="a" href="#/contact?topic=presale" variant="default" size="md" radius={actionRadius} vars={outlinedActionOnDark}>
              Request presale details
            </Button>
          </div>
        </Paper>
      </div>
    </>
  );
}

function Lots({ openCookieSettings }) {
  const { videoRef: progressRef, reduceMotion } = useVisibleVideo();
  return (
    <>
      <Suspense fallback={<Paper withBorder radius="lg" p="xl"><Title order={1}>Find your lot</Title><Text role="status">Loading site plan…</Text></Paper>}>
        <SitePlan actionRadius={actionRadius} actionClassName={styles.primaryAction} />
      </Suspense>
      <Paper
        component="section"
        aria-labelledby="location-heading"
        className={styles.location}
        display="grid"
        bg="var(--navy-panel)"
        radius="1.5rem"
      >
        <div className={styles.locationDetails}>
          <Title order={2} id="location-heading">Find The Shores</Title>
          <Text className={styles.lead}>
            North shore of Lake Isle, near Highway 633<br />
            Lac Ste. Anne County, Alberta
          </Text>
          <Button component="a" href={siteMapLink} variant="default" size="md" radius={actionRadius} vars={outlinedActionOnDark}>
            Open in Google Maps
          </Button>
          <UnstyledButton className={styles.mapCookieSettings} aria-haspopup="dialog" onClick={openCookieSettings}>
            Map &amp; cookies
          </UnstyledButton>
        </div>
        <iframe
          className={styles.locationMap}
          title="Map of The Shores at Lake Isle"
          src={siteMapEmbed}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </Paper>
      <section className={styles.progress} aria-labelledby="progress-heading">
        <Title order={2} id="progress-heading">Development progress</Title>
        <video
          ref={progressRef}
          className={`${styles.siteVideo} ${styles.progressVideo}`}
          aria-labelledby="progress-heading"
          controls
          playsInline
          preload={reduceMotion ? 'none' : 'metadata'}
          poster={`${publicBase}images/development-progress-poster.jpg`}
          width="1280"
          height="720"
        >
          <source src={`${publicBase}videos/development-progress.mp4`} type="video/mp4" />
          <a href={`${publicBase}videos/development-progress.mp4`}>Open the development progress video</a>
        </video>
      </section>
      <SiteGallery />
    </>
  );
}

function Contact({ hash }) {
  const inquiryParams = new URLSearchParams(hash.split('?')[1]);
  const requestedUnit = inquiryParams.get('unit') ?? '';
  const presaleInquiry = inquiryParams.get('topic') === 'presale';
  const inquiryMessage = presaleInquiry ? 'I’d like to learn more about presale pricing and current lot availability at The Shores.' : '';
  const inquiryUnit = /^(?:[1-9]|[1-6]\d|7[0-7])$/.test(requestedUnit) ? `Phase 1A, Unit ${requestedUnit}` : '';
  const nameInputRef = useRef(null);
  const [errors, setErrors] = useState({});
  const [submission, setSubmission] = useState(null);
  const [sending, setSending] = useState(false);
  const submissionInProgress = useRef(false);

  useEffect(() => {
    if (!inquiryUnit) return;
    // Run after navigation restores the page position and main-content focus.
    const frame = requestAnimationFrame(() => nameInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [inquiryUnit]);

  async function submitInquiry(event) {
    event.preventDefault();
    if (submissionInProgress.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const values = Object.fromEntries(Object.keys(inquiryLimits).map((name) => [name, data.get(name).trim()]));
    const fieldErrors = validateInquiry(values);
    setErrors(fieldErrors);
    setSubmission(null);

    const firstError = Array.from(form.elements).find(({ name }) => fieldErrors[name]);
    if (firstError) {
      requestAnimationFrame(() => firstError.focus());
      return;
    }

    Object.entries(values).forEach(([name, value]) => {
      data.set(name, value);
    });
    submissionInProgress.current = true;
    setSending(true);
    try {
      const error = await sendInquiry(data);
      if (error) setSubmission({ error });
      else {
        form.reset();
        setSubmission({ success: true });
      }
    } catch {
      setSubmission({ error: 'We couldn’t confirm delivery. Please try again.' });
    } finally {
      submissionInProgress.current = false;
      setSending(false);
    }
  }

  function handleInquiryChange(event) {
    const { name } = event.target;
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    setSubmission(null);
  }

  function fieldProps(name) {
    return {
      name,
      maxLength: inquiryLimits[name],
      classNames: inquiryFieldStyles,
      size: 'md',
      error: errors[name],
      readOnly: sending,
    };
  }

  return (
    <div className={styles.contactSections}>
    <div className={`${styles.splitPanel} ${styles.contactPanel}`}>
      <section className={styles.pageIntro} aria-labelledby="contact-heading">
        <Title order={1} id="contact-heading">Ask about a lot or phase</Title>
        <Text className={styles.lead}>
          {presaleInquiry
            ? 'Tell us about your plans. Ask about presale pricing, current lot availability or arranging a visit.'
            : 'Tell us which lot or phase interests you, or ask about visiting The Shores.'}
        </Text>
        {(contactEmail || contactPhone) && (
          <address className={styles.contactOptions}>
            {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}
            {contactPhone && <a href={`tel:${contactPhone.replace(/[^\d+]/gu, '')}`}>{contactPhone}</a>}
          </address>
        )}
      </section>
      <form
        className={styles.form}
        noValidate
        onSubmit={submitInquiry}
        onChange={handleInquiryChange}
      >
        <TextInput ref={nameInputRef} {...fieldProps('name')} label="Name" autoComplete="name" required />
        <TextInput {...fieldProps('email')} type="email" label="Email" autoComplete="email" required />
        <TextInput {...fieldProps('phone')} type="tel" label="Phone" autoComplete="tel" />
        <TextInput key={inquiryUnit} {...fieldProps('lotOrPhase')} label="Unit or phase of interest" defaultValue={inquiryUnit} />
        <Textarea key={presaleInquiry ? 'presale' : 'general'} {...fieldProps('message')} label="Message" defaultValue={inquiryMessage} required rows={4} className={styles.inquiryWide} />
        <div className={styles.inquiryActions}>
          <Button type="submit" size="md" radius={actionRadius} className={styles.primaryAction} loading={sending}>
            Send inquiry
          </Button>
          {submission?.error && <Text role="alert" size="sm">{submission.error}</Text>}
          {submission?.success && <Text role="status" size="sm">Thank you. Your inquiry was sent.</Text>}
        </div>
      </form>
    </div>
    <BrokerInquiry className={styles.brokerPanel} />
    </div>
  );
}

const inquiryFieldStyles = {
  label: styles.inquiryLabel,
  input: styles.inquiryInput,
  required: styles.inquiryRequired,
  error: styles.inquiryError,
};

const pageContent = { home: Home, lots: Lots, contact: Contact };

function CookieActions({ onChoice }) {
  return (
    <div className={styles.cookieActions}>
      <Button radius={actionRadius} className={styles.primaryAction} onClick={() => onChoice('acknowledged')}>Got it</Button>
    </div>
  );
}

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [cookieChoice, setCookieChoice] = useState(readCookieChoice);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const activePage = getPage(hash);
  const Page = pageContent[activePage];
  const mainClasses = [styles.main, activePage !== 'home' && styles.innerPage]
    .filter(Boolean)
    .join(' ');

  function openCookieSettings() {
    setCookieSettingsOpen(true);
  }

  function chooseCookies(choice) {
    setCookieChoice(choice);
    setCookieSettingsOpen(false);
    try {
      window.localStorage.setItem(cookieChoiceKey, choice);
    } catch {
      // The in-memory choice still applies if browser storage is blocked.
    }
  }

  useEffect(() => {
    const navigate = () => setHash(window.location.hash);
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  useEffect(() => {
    if (hash === overviewHash) {
      goToVision();
      return;
    }
    window.scrollTo(0, 0);
    document.getElementById('content')?.focus({ preventScroll: true });
  }, [hash]);

  useEffect(() => {
    const { title, description } = pages.find(({ id }) => id === activePage);
    document.title = title;
    document.querySelector('meta[name="description"]').content = description;
  }, [activePage]);

  return (
    <div className={styles.site}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <a href="#/home" className={styles.brand}>
            <img className={styles.brandMark} src={`${publicBase}download.png`} alt="" width="240" height="202" />
            <img className={styles.wordmark} src={`${publicBase}images/the-shores-wordmark.svg`} alt="The Shores at Lake Isle" width="960" height="173" />
          </a>
          <nav aria-label="Main navigation" className={styles.nav}>
            {pages.map(({ id, label }) => (
              <a key={id} href={`#/${id}`} aria-current={id === activePage ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
        </div>
      </header>
      <Paper component="aside" aria-label="Special offer" radius={0} className={styles.promoBanner}>
        <div className={`${styles.container} ${styles.promoContent}`}>
          <div className={styles.promoMessage}>
            <div className={styles.promoSeal}>
              <span className={styles.promoPercentage}>30%</span>
            </div>
            <div>
              <Text className={styles.promoHeadline}>Now preselling</Text>
              <Text className={styles.promoLabel}>below appraised value.</Text>
            </div>
          </div>
          <Button
            component="a"
            href="#/lots"
            radius={actionRadius}
            className={styles.promoAction}
            styles={{ root: {
              color: '#101f34',
              '--button-bg': '#bd9b60',
              '--button-hover': '#d0ad70',
              '--button-color': '#101f34',
              '--button-hover-color': '#101f34',
            } }}
          >
            Explore presale lots <span aria-hidden="true">&nbsp;→</span>
          </Button>
        </div>
      </Paper>
      <main id="content" tabIndex={-1} className={mainClasses}>
        <Page hash={hash} openCookieSettings={openCookieSettings} />
      </main>
      <footer className={styles.footer}>
        <Text size="sm">© {new Date().getFullYear()} Richland Developments AB LTD.</Text>
        <Text size="xs">All rights reserved.</Text>
      </footer>
      {!cookieChoice && (
        <Paper component="aside" aria-labelledby="cookie-notice-title" className={`${styles.cookieBanner} ${styles.cookieSurface}`} shadow="md" radius={0}>
          <div className={`${styles.container} ${styles.cookieBannerContent}`}>
            <div>
              <Title order={2} id="cookie-notice-title" className={styles.cookieTitle}>Map &amp; cookies</Title>
              <Text size="sm">{cookieNotice}</Text>
            </div>
            <CookieActions onChoice={chooseCookies} />
          </div>
        </Paper>
      )}
      <Modal
        opened={cookieSettingsOpen}
        onClose={() => setCookieSettingsOpen(false)}
        title="Map & cookies"
        centered
        size="sm"
        radius="lg"
        classNames={{ content: styles.cookieSurface }}
        closeButtonProps={{ 'aria-label': 'Close map information' }}
        styles={{ inner: { insetInline: 0 } }}
        withinPortal={false}
      >
        <Text size="sm">{cookieNotice}</Text>
        <Text component="a" href="https://policies.google.com/technologies/cookies" size="sm" mt="sm" className={styles.cookieLink}>
          How Google uses cookies
        </Text>
        <CookieActions onChoice={chooseCookies} />
      </Modal>
    </div>
  );
}
