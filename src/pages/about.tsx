import { Explore } from '../components/marketing';

export const About = () => (
  <section className="hero">
    <div className="container split hero-inner">
      <div className="hero-text">
        <h1>Built for African ambition.</h1>
        <p className="lede">
          Nithly is building a connected customer platform for businesses in Africa and beyond.
        </p>
        <p>
          We’re starting with tools that help businesses capture customer interest and keep
          enquiries organised. Our long-term vision is to help businesses acquire, manage, convert
          and retain customers through one connected platform.
        </p>
        <div className="actions">
          <Explore />
        </div>
      </div>
      <figure className="about-photo">
        <img
          src="/studio.webp"
          width="1254"
          height="1254"
          alt="Two entrepreneurs discussing a project in a design studio"
        />
        <figcaption>Illustrative scene</figcaption>
      </figure>
    </div>
  </section>
);
