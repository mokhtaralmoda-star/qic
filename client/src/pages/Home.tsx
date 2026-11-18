import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Star,
  Trophy,
} from "lucide-react";
import QicHeader from "@/components/QicHeader";
import QicFooter from "@/components/QicFooter";
import {
  awards,
  image,
  legacySlides,
  official,
  products,
  promos,
  reviews,
} from "@/lib/qic-data";
import articles from "@/lib/qic-articles.json";

function ExternalLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

function CarouselControls({
  count,
  active,
  onChange,
  label,
}: {
  count: number;
  active: number;
  onChange: (next: number) => void;
  label: string;
}) {
  return (
    <div className="carousel-controls" aria-label={`${label} controls`}>
      <button
        aria-label={`Previous ${label}`}
        onClick={() => onChange((active - 1 + count) % count)}
      >
        <ChevronUp size={18} />
      </button>
      <div className="carousel-dots">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            className={active === i ? "active" : ""}
            aria-label={`Show ${label} ${i + 1}`}
            aria-current={active === i ? "true" : undefined}
            onClick={() => onChange(i)}
          >
            <span />
          </button>
        ))}
      </div>
      <button
        aria-label={`Next ${label}`}
        onClick={() => onChange((active + 1) % count)}
      >
        <ChevronDown size={18} />
      </button>
    </div>
  );
}

function InsuranceSection() {
  return (
    <section className="insurance-section page-shell" id="insurance">
      <div className="hero-heading">
        <h1>The best insurance company in Qatar</h1>
        <span className="award-caption">
          <Trophy size={20} /> Insurer of The Year in Qatar 2026
        </span>
      </div>
      <nav className="mobile-quick-actions" aria-label="Quick services">
        <ExternalLink href="https://app.qic.online/en">
          <span>
            <img src="/qic-assets/qic-app-shortcut.svg" alt="" />
          </span>
          Get QIC App
        </ExternalLink>
        <ExternalLink href={official("/insurance-renewal")}>
          <span>
            <img src="/qic-assets/renew-shortcut.svg" alt="" />
          </span>
          Renew policy
        </ExternalLink>
        <ExternalLink href={official("/claims")}>
          <span>
            <img src="/qic-assets/claims-shortcut.svg" alt="" />
          </span>
          Claims
        </ExternalLink>
      </nav>
      <div className="insurance-layout">
        <div className="insurance-main">
          <ExternalLink
            className="car-card insurance-card"
            href={official("/car-insurance")}
          >
            <div className="card-copy">
              <h2>Car insurance</h2>
              <p>
                <span className="desktop-label">
                  TPL or comprehensive coverage
                </span>
                <span className="mobile-label">TPL or comprehensive</span>
              </p>
              <span className="qic-button white buy-policy">Buy policy</span>
            </div>
            <picture>
              <source
                media="(max-width: 640px)"
                srcSet={image("car-with-coins-mobile.BvV46SlE.webp")}
              />
              <img
                src={image("car-with-coins.CtcJpaoV.webp")}
                alt="White SUV with QIC Coins"
                fetchPriority="high"
              />
            </picture>
          </ExternalLink>
          <div className="insurance-small-row">
            <ExternalLink
              className="visitors-card insurance-card"
              href={official("/visitors")}
            >
              <div className="card-copy">
                <h2>
                  <span className="desktop-label">
                    Mandatory visitors'
                    <br />
                    insurance
                  </span>
                  <span className="mobile-label">Visitors</span>
                </h2>
                <p>
                  Obligatory insurance
                  <br />
                  to visit Qatar
                </p>
              </div>
              <img
                src={image("visitors-en.C-qrlrGf.webp")}
                alt="Qatar visitor insurance illustration"
              />
            </ExternalLink>
            <ExternalLink
              className="travel-card insurance-card"
              href={official("/travel-insurance")}
            >
              <div className="card-copy">
                <h2>
                  <span className="desktop-label">
                    Travel outbound
                    <br />
                    insurance
                  </span>
                  <span className="mobile-label">Travel</span>
                </h2>
                <p>
                  Coverage for trips
                  <br />
                  abroad from Qatar
                </p>
              </div>
              <img
                src={image("travel-en.DNH56G8c.webp")}
                alt="Globe with a location pin"
              />
            </ExternalLink>
          </div>
        </div>
        <div className="insurance-side">
          <ExternalLink
            className="hotels-card insurance-card"
            href={official("/travel/hotels")}
          >
            <div className="card-copy">
              <h2>
                Hotels <span className="new-badge">New</span>
              </h2>
              <p>
                Find & book your stay in Qatar
                <br />
                or abroad
              </p>
            </div>
          </ExternalLink>
          <ExternalLink
            className="health-card insurance-card"
            href={official("/life-health-protection")}
          >
            <div className="card-copy">
              <h2>Life & health insurance</h2>
              <p>
                Protection for you and your
                <br className="desktop-break" /> family, whatever life brings
              </p>
            </div>
            <img
              src={image("health.BEvDjoeU.png")}
              alt="Life and health protection"
            />
          </ExternalLink>
        </div>
      </div>
      <nav className="product-shortcuts" aria-label="More insurance products">
        {products.map(p => (
          <ExternalLink key={p.label} href={official(p.path)}>
            <span>
              <img src={image(p.image)} alt="" />
            </span>
            <span>{p.label}</span>
          </ExternalLink>
        ))}
      </nav>
    </section>
  );
}

function CityServices() {
  return (
    <section className="city-section page-shell">
      <h2>City services</h2>
      <div className="city-cards">
        <ExternalLink
          className="city-card market-card"
          href={official("/market")}
        >
          <div>
            <h3>QIC Market</h3>
            <p>Buy & sell cars in Qatar</p>
          </div>
        </ExternalLink>
        <ExternalLink
          className="city-card events-card"
          href={official("/travel/experiences")}
        >
          <div>
            <h3>Events</h3>
            <p>
              Get tickets to concerts,
              <br />
              desert safaris, and more
            </p>
          </div>
          <img
            className="event-girl"
            src={image("events-girl.BF2LZZLc.webp")}
            alt="Enjoy events in Qatar"
          />
          <img
            className="event-calendar"
            src={image("events-calendar-en.BMZZgU7i.webp")}
            alt=""
          />
        </ExternalLink>
        <ExternalLink className="city-card reads-card" href={official("/blog")}>
          <div>
            <h3>QIC Reads</h3>
            <p>
              Explore your guide
              <br />
              to living in Qatar
            </p>
          </div>
        </ExternalLink>
      </div>
    </section>
  );
}

function TrustStatistics() {
  const stats = [
    { src: "/qic-rating.svg", label: "Review rating" },
    { src: image("age.Co8pyfgY.svg"), label: "Proven legacy" },
    { src: "/qic-clients.svg", label: "Clients in GCC" },
    { src: image("esg-rating.DQpM99N0.svg"), label: "Top ESG rating" },
  ];
  return (
    <section
      className="trust-statistics page-shell"
      aria-label="QIC in numbers"
    >
      {stats.map(stat => (
        <div key={stat.label}>
          <div className="stat-image">
            <img
              src={stat.src}
              alt={
                stat.label === "Review rating"
                  ? "4.7 stars"
                  : stat.label === "Clients in GCC"
                    ? "2 million plus"
                    : stat.label
              }
              loading="lazy"
            />
          </div>
          <p>{stat.label}</p>
        </div>
      ))}
    </section>
  );
}

function PromoCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = window.setInterval(
      () => setActive(i => (i + 1) % promos.length),
      6500
    );
    return () => window.clearInterval(timer);
  }, [paused]);
  const promo = promos[active];
  return (
    <section
      className="promo-section page-shell"
      aria-label="QIC offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false);
      }}
    >
      <div className={`promo-banner promo-${promo.theme}`}>
        <div className="promo-copy" key={promo.title}>
          <h2>{promo.title}</h2>
          <p>{promo.description}</p>
          <ExternalLink className="qic-button white" href={promo.href}>
            {promo.action}
          </ExternalLink>
        </div>
        <img
          className="promo-image"
          src={image(promo.image)}
          alt={promo.title}
          loading="lazy"
        />
        <CarouselControls
          count={promos.length}
          active={active}
          onChange={setActive}
          label="offer"
        />
      </div>
    </section>
  );
}

function LegacyCarousel() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(
      () => setActive(i => (i + 1) % legacySlides.length),
      7200
    );
    return () => window.clearInterval(timer);
  }, []);
  return (
    <section className="legacy-section page-shell" aria-label="Our story">
      <div className="legacy-banner">
        <img src={image(legacySlides[active].image)} alt="" loading="lazy" />
        <h2 key={active}>{legacySlides[active].title}</h2>
        <CarouselControls
          count={legacySlides.length}
          active={active}
          onChange={setActive}
          label="story"
        />
      </div>
      <div className="legacy-mobile">
        {legacySlides.map(slide => (
          <div key={slide.title}>
            <p>{slide.title}</p>
            <img src={image(slide.image)} alt="" loading="lazy" />
          </div>
        ))}
      </div>
    </section>
  );
}

function AwardsSection() {
  return (
    <section className="awards-section page-shell section-gap">
      <h2>Our awards</h2>
      <div className="award-cards">
        {awards.map(award => (
          <article key={award.title} className="award-card">
            <img
              src={image("qic-awards.e_NKHUJT.png")}
              alt="QIC award shield and laurel"
              loading="lazy"
            />
            <h3>{award.title}</h3>
            <p>{award.source}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function ReadsSection() {
  return (
    <section className="reads-section page-shell section-gap">
      <div className="section-heading">
        <h2>Your guide to living in Qatar</h2>
        <ExternalLink className="qic-button outline" href={official("/blog")}>
          Open QIC Reads <ArrowUpRight size={19} />
        </ExternalLink>
      </div>
      <div className="article-cards">
        {articles.map(article => (
          <ExternalLink
            key={article.href}
            href={article.href}
            className="article-card"
          >
            <div className="article-picture">
              <img src={article.image} alt="" loading="lazy" />
            </div>
            <span className="read-time">{article.minutes}</span>
            <h3>{article.title}</h3>
            <span className="article-arrow">
              <ArrowUpRight size={23} />
            </span>
          </ExternalLink>
        ))}
        <ExternalLink className="article-more" href={official("/blog")}>
          <span>
            Read more on
            <br />
            QIC Reads
          </span>
          <ArrowRight size={30} />
        </ExternalLink>
      </div>
    </section>
  );
}

function ReviewsSection() {
  return (
    <section className="reviews-section section-gap" id="reviews">
      <div className="page-shell">
        <div className="reviews-heading">
          <h2>
            Trusted by over 650,000
            <br />
            customers in Qatar
          </h2>
          <div>
            <p>4.7 rating based on 3,500 reviews on Google</p>
            <span className="google-stars" aria-label="4.7 out of 5 stars">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} size={21} fill="currentColor" strokeWidth={0} />
              ))}
            </span>
          </div>
        </div>
        <div className="review-masonry">
          {reviews.map(review => (
            <article
              key={review.name}
              className={`review-card ${review.highlighted ? "highlighted" : ""}`}
            >
              <div className="review-stars" aria-label="5 stars">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} size={15} fill="currentColor" strokeWidth={0} />
                ))}
              </div>
              <p>{review.text}</p>
              <div className="review-author">
                <img src={image(review.avatar)} alt="" loading="lazy" />
                <div>
                  <h3>{review.name}</h3>
                  <span>{review.date}</span>
                </div>
                <span className="google-mark" aria-label="Google">
                  G
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function GroupSection() {
  return (
    <section className="group-section page-shell section-gap">
      <div className="group-card">
        <div className="group-copy">
          <h2>QIC Group</h2>
          <p>
            Founded in 1964, QIC was the first domestic insurance company in the
            State of Qatar. Today, QIC is the market leader in Qatar, a dominant
            insurer in the MENA region, and one of the highest rated insurers in
            the Gulf region.
          </p>
          <div className="group-mobile-statistics">
            <div>
              <strong>700</strong>
              <span>Team Members</span>
            </div>
            <div>
              <strong>54</strong>
              <span>Countries Around the World</span>
            </div>
          </div>
          <ExternalLink href="https://qic-group.com/">
            Visit QIC Group website <ArrowUpRight size={18} />
          </ExternalLink>
        </div>
        <img
          src={image("map-en.bmRaWCtL.png")}
          alt="QIC Group's global presence"
          loading="lazy"
        />
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <QicHeader />
      <main id="main-content">
        <InsuranceSection />
        <CityServices />
        <TrustStatistics />
        <PromoCarousel />
        <LegacyCarousel />
        <AwardsSection />
        <ReadsSection />
        <ReviewsSection />
        <GroupSection />
        <QicFooter />
      </main>
    </>
  );
}
