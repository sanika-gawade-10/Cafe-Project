
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Coffee,
  Heart,
  MapPin,
  Clock3,
  UtensilsCrossed,
  Leaf,
  Sparkles,
  MessageCircle,
  Mail,
  Phone
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/landing.css";

const menuItems = [
  {
    name: "Velvet Cappuccino",
    category: "COFFEE · SIGNATURE",
    description: "A smooth double shot topped with silky steamed milk.",
    price: "₹180",
    image:
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Berry French Toast",
    category: "ALL-DAY BREAKFAST",
    description: "Golden brioche, fresh berries and a little maple sweetness.",
    price: "₹290",
    image:
      "https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=900&q=85"
  },
  {
    name: "Garden Club Sandwich",
    category: "FRESH & FILLING",
    description: "Crisp greens, grilled vegetables and our house-made spread.",
    price: "₹260",
    image:
      "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=900&q=85"
  }
];

export default function Landing() {
  const { user, checking } = useAuth();

  if (checking) {
    return <div className="page-loading">Loading…</div>;
  }

  if (user) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin" : "/customer"}
        replace
      />
    );
  }

  return (
    <main className="cafe-site">
      <div className="cafe-topline">
        <span>GOOD FOOD. GOOD COFFEE. GOOD COMPANY.</span>
        <span>
          MADE FRESH, SERVED WITH LOVE <Heart size={12} />
        </span>
      </div>

      <header className="cafe-nav">
        <a className="cafe-brand" href="#home" aria-label="Brew & Bloom home">
          <span className="cafe-brand-icon">
            <Coffee size={22} strokeWidth={1.8} />
          </span>
          <span>
            brew <i>&</i> bloom
            <small>CAFÉ · KITCHEN</small>
          </span>
        </a>

        <nav aria-label="Main navigation">
          <a href="#home">Home</a>
          <a href="#menu">Our Menu</a>
          <a href="#story">Our Story</a>
          <a href="#visit">Visit Us</a>
        </nav>

        <div className="cafe-nav-actions">
          <Link className="cafe-login" to="/login">
            Login
          </Link>
          <Link className="cafe-contact-btn" to="/login">
            Contact us <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>

      <section className="cafe-hero" id="home">
        <div className="cafe-hero-content">
          <div className="cafe-kicker">
            <span />
            YOUR NEIGHBOURHOOD HAPPY PLACE
          </div>

          <h1>
            A little pause.
            <br />
            A lot of <em>delight.</em>
          </h1>

          <p>
            Freshly brewed coffee, comforting plates and warm conversations.
            Pull up a chair — there's always room for one more.
          </p>

          <div className="cafe-hero-actions">
            <a className="cafe-primary-btn" href="#menu">
              Explore our menu <ArrowRight size={17} />
            </a>
            <a className="cafe-quiet-link" href="#story">
              Get to know us
            </a>
          </div>

          <div className="cafe-hero-note">
            <Leaf size={16} />
            Thoughtfully made · Freshly served · Always welcoming
          </div>
        </div>

        <div className="cafe-hero-photos">
          <div className="cafe-photo-main">
            <img
              src="https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1200&q=90"
              alt="Warm and welcoming café interior"
            />
            <span className="photo-caption">YOUR TABLE IS WAITING</span>
          </div>

          <div className="cafe-photo-small">
            <img
              src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=85"
              alt="Freshly brewed coffee being prepared"
            />
          </div>

          <div className="cafe-round-stamp">
            <span>BREWED WITH</span>
            <Heart size={17} fill="currentColor" />
            <span>LOVE DAILY</span>
          </div>
        </div>

        <a className="cafe-scroll" href="#menu">
          SCROLL TO DISCOVER <span>↓</span>
        </a>
      </section>

      <section className="cafe-intro-strip">
        <div>
          <span className="intro-icon">
            <Coffee size={20} />
          </span>
          <p>
            <b>Good coffee</b>
            <small>Made just the way you like it</small>
          </p>
        </div>

        <div>
          <span className="intro-icon">
            <UtensilsCrossed size={20} />
          </span>
          <p>
            <b>Fresh plates</b>
            <small>Simple ingredients, lovely flavours</small>
          </p>
        </div>

        <div>
          <span className="intro-icon">
            <Heart size={20} />
          </span>
          <p>
            <b>Warm moments</b>
            <small>Come as you are, stay a little</small>
          </p>
        </div>
      </section>

      <section className="cafe-menu-section" id="menu">
        <div className="cafe-section-heading">
          <div>
            <div className="cafe-kicker">A FEW HOUSE FAVOURITES</div>
            <h2>
              Made to make
              <br />
              <em>your day.</em>
            </h2>
          </div>

          <p>
            From your first morning coffee to a slow afternoon bite,
            there's something lovely waiting on the menu.
          </p>
        </div>

        <div className="cafe-menu-grid">
          {menuItems.map((item) => (
            <article className="cafe-menu-card" key={item.name}>
              <div className="cafe-menu-image">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  onError={(event) => {
                    event.currentTarget.src =
                      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85";
                  }}
                />
                <span>{item.category}</span>
              </div>

              <div className="cafe-menu-info">
                <div>
                  <h3>{item.name}</h3>
                  <b>{item.price}</b>
                </div>
                <p>{item.description}</p>
              </div>
            </article>
          ))}
        </div>

        <p className="cafe-menu-footnote">
          A little preview of our menu. Visit us to explore the day's specials.
        </p>
      </section>

      <section className="cafe-story-section" id="story">
        <div className="cafe-story-image">
          <img
            src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1100&q=90"
            alt="Cosy café space with natural light"
          />
          <span>THE BREW & BLOOM FEELING</span>
        </div>

        <div className="cafe-story-copy">
          <div className="cafe-kicker">MORE THAN JUST A CAFÉ</div>

          <h2>
            Come for the coffee.
            <br />
            <em>Stay for the feeling.</em>
          </h2>

          <p>
            Brew & Bloom is imagined as that familiar corner where mornings
            feel brighter and afternoons slow down. We believe the best
            moments are often the simplest — a favourite cup, a good meal
            and people you love being around.
          </p>

          <p>
            Whether you're catching up, taking a breather or treating
            yourself, make yourself at home.
          </p>

          <Link className="cafe-story-link" to="/login">
            Have a question? Talk to us <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="cafe-visit-section" id="visit">
        <div className="cafe-visit-copy">
          <div className="cafe-kicker">WE'D LOVE TO SEE YOU</div>

          <h2>
            Your corner.
            <br />
            <em>Your kind of café.</em>
          </h2>

          <p>
            Drop by for a coffee, bring a friend for lunch or send us a
            message if you need a hand. We're always happy to help.
          </p>

          <div className="cafe-visit-details">
            <div>
              <MapPin size={18} />
              <span>
                <b>Find your way to us</b>
                <small>Your neighbourhood café</small>
              </span>
            </div>

            <div>
              <Clock3 size={18} />
              <span>
                <b>Made fresh through the day</b>
                <small>Check with us for today's timings</small>
              </span>
            </div>
          </div>

          <Link className="cafe-primary-btn" to="/login">
            Get in touch <MessageCircle size={16} />
          </Link>
        </div>

        <div className="cafe-visit-image">
          <img
            src="https://images.unsplash.com/photo-1493857671505-72967e2e2760?auto=format&fit=crop&w=1100&q=90"
            alt="Sunlit café table ready for guests"
          />

          <div className="visit-image-note">
            <Sparkles size={17} />
            <span>
              A good day starts
              <br />
              with a good cup.
            </span>
          </div>
        </div>
      </section>

      <section className="cafe-bottom-cta">
        <div>
          <span>ONE MORE CUP?</span>
          <h2>
            We'll save you a
            <br />
            <em>warm welcome.</em>
          </h2>
        </div>

        <Link to="/login" className="cafe-primary-btn">
          Customer support <ArrowRight size={17} />
        </Link>
      </section>

      <footer className="cafe-footer">
        <div className="cafe-footer-main">
          <div className="cafe-footer-brand-block">
            <a
              className="cafe-brand"
              href="#home"
              aria-label="Brew and Bloom home"
            >
              <span className="cafe-brand-icon">
                <Coffee size={21} />
              </span>
              <span>
                brew <i>&</i> bloom
                <small>CAFÉ · KITCHEN</small>
              </span>
            </a>

            <p>Good food. Good coffee. Good company.</p>

            <span className="cafe-footer-tagline">
              A little pause in your day, made a little lovelier.
            </span>
          </div>

          <div className="cafe-footer-column">
            <h3>Explore</h3>
            <a href="#menu">Our Menu</a>
            <a href="#story">Our Story</a>
            <a href="#visit">Visit Us</a>
            <Link to="/login">Customer Login</Link>
            <Link to="/terms">Terms & Conditions</Link>
          </div>

          <div className="cafe-footer-column cafe-footer-contact">
            <h3>Say hello</h3>

            <a href="mailto:hello@brewandbloomcafe.com">
              <span className="cafe-footer-contact-icon">
                <Mail size={16} />
              </span>
              <span>
                <small>Email us</small>
                hello@brewandbloomcafe.com
              </span>
            </a>

            <a href="tel:+919876543210">
              <span className="cafe-footer-contact-icon">
                <Phone size={16} />
              </span>
              <span>
                <small>Call us</small>
                +91 98765 43210
              </span>
            </a>

            <div className="cafe-footer-contact-note">
              For questions, feedback or a little help, we're here for you.
            </div>
          </div>
        </div>

        <div className="cafe-footer-bottom">
          <small>
            © {new Date().getFullYear()} Brew & Bloom Café. All rights reserved.
          </small>
          <a href="#home">Back to top ↑</a>
        </div>
      </footer>
    </main>
  );
}
