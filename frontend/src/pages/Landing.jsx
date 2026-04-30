import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useAuth } from "../contexts/AuthContext";

/**
 * Each service card is presented as a before/after pair of images.
 * Clicking a card sends the user into the upload flow (logged in)
 * or to the registration flow (logged out).
 */
const SERVICES = [
  {
    key: "ghost_mannequin",
    title: "Mannequin fantôme",
    subtitle: "Mannequin invisible 3D",
    description:
      "Visualisez votre produit sur un mannequin réaliste et voyez-le prendre vie.",
    before: {
      url: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80",
      alt: "Vêtement à plat sur fond clair",
    },
    after: {
      url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80",
      alt: "Vêtement présenté sur un mannequin invisible",
    },
  },
  {
    key: "lifestyle",
    title: "Mise en scène lifestyle",
    subtitle: "Décor narratif",
    description:
      "Créez des images lifestyle saisissantes qui racontent une histoire.",
    before: {
      url: "https://images.unsplash.com/photo-1681237398100-4d3b1618b6c4?crop=entropy&cs=srgb&fm=jpg&w=800&q=80",
      alt: "Produit isolé sur fond neutre",
    },
    after: {
      url: "https://images.unsplash.com/photo-1773565744218-d8d11de58362?crop=entropy&cs=srgb&fm=jpg&w=800&q=80",
      alt: "Produit dans un décor lifestyle",
    },
  },
  {
    key: "recolor",
    title: "Recolorisation",
    subtitle: "Changement de teinte",
    description:
      "Changez la couleur de votre produit, totalement ou partiellement.",
    before: {
      url: "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80",
      alt: "Vêtement turquoise",
    },
    after: {
      url: "https://images.unsplash.com/photo-1602810316693-3667c854239a?auto=format&fit=crop&w=800&q=80",
      alt: "Même vêtement en jaune",
    },
  },
  {
    key: "enhancement",
    title: "Embellissement produit",
    subtitle: "Qualité studio",
    description:
      "Obtenez une image de votre produit soignée et professionnelle.",
    before: {
      url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
      alt: "Photo amateur d'un produit",
    },
    after: {
      url: "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=800&q=80",
      alt: "Photo professionnelle du même produit",
    },
  },
];

function ServiceCard({ service, onSelect, index }) {
  return (
    <article
      className="card-sharp overflow-hidden flex flex-col group cursor-pointer transition-transform duration-300 hover:-translate-y-1"
      onClick={() => onSelect(service.key)}
      data-testid={`service-card-${service.key}`}
    >
      {/* Before / after visual — two stacked images with a divider */}
      <div className="grid grid-cols-2 gap-px bg-surfaceborder">
        <figure className="relative bg-surfacelight">
          <img
            src={service.before.url}
            alt={service.before.alt}
            className="w-full aspect-[4/5] object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            loading="lazy"
          />
          <figcaption className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-anthracite text-[10px] uppercase tracking-[0.18em] font-medium px-2 py-1 rounded-sm">
            Avant
          </figcaption>
        </figure>
        <figure className="relative bg-surfacelight">
          <img
            src={service.after.url}
            alt={service.after.alt}
            className="w-full aspect-[4/5] object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            loading="lazy"
          />
          <figcaption className="absolute top-3 right-3 bg-anthracite text-white text-[10px] uppercase tracking-[0.18em] font-medium px-2 py-1 rounded-sm">
            Après
          </figcaption>
        </figure>
        <div className="absolute" />
      </div>

      <div className="p-6 lg:p-8 flex flex-col flex-1">
        <p className="eyebrow">0{index + 1} — {service.subtitle}</p>
        <h3 className="font-display text-2xl text-anthracite mt-3">
          {service.title}
        </h3>
        <p className="text-sm text-mutedink mt-3 leading-relaxed flex-1">
          {service.description}
        </p>
        <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accentblue group-hover:gap-3 transition-all">
          Essayer ce service
          <ArrowRight size={14} weight="bold" />
        </div>
      </div>
    </article>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSelect = () => {
    if (user) navigate("/studio");
    else navigate("/inscription");
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Compact hero */}
      <section className="relative">
        <div className="grain" />
        <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-16 pb-12 lg:pt-20 lg:pb-16">
          <p className="eyebrow mb-5 animate-fade-up">Studio de production visuelle</p>
          <h1
            className="font-display text-[40px] leading-[1.05] sm:text-5xl lg:text-6xl text-anthracite tracking-tight max-w-4xl animate-fade-up"
            style={{ animationDelay: "60ms" }}
          >
            Transformez une photo produit
            <span className="block text-accentblue italic font-medium">
              en catalogue complet.
            </span>
          </h1>
          <p
            className="mt-6 max-w-xl text-base leading-relaxed text-anthracite/70 animate-fade-up"
            style={{ animationDelay: "120ms" }}
          >
            Sélectionnez un service ci-dessous, déposez ou capturez votre image, et obtenez une déclinaison prête à publier en moins d'une minute.
          </p>
          <div
            className="mt-8 flex flex-wrap items-center gap-3 animate-fade-up"
            style={{ animationDelay: "180ms" }}
          >
            <Link
              to={user ? "/studio" : "/inscription"}
              className="btn-primary"
              data-testid="hero-cta-start"
            >
              Lancer une production
              <ArrowRight size={16} weight="bold" />
            </Link>
            {!user && (
              <Link
                to="/connexion"
                className="btn-outline"
                data-testid="hero-cta-login"
              >
                J'ai déjà un compte
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Services tableau */}
      <section
        id="services"
        className="bg-surfacelight/40 border-t border-surfaceborder"
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
            <div>
              <p className="eyebrow">Services</p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-anthracite mt-3 max-w-2xl">
                Quatre transformations, un seul atelier.
              </h2>
            </div>
            <p className="text-sm text-mutedink max-w-sm">
              Chaque service applique un traitement précis à votre image source. Combinez-les pour produire une série cohérente.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {SERVICES.map((s, i) => (
              <ServiceCard
                key={s.key}
                service={s}
                index={i}
                onSelect={handleSelect}
              />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20">
          <div className="max-w-2xl mb-12">
            <p className="eyebrow">Fonctionnement</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-anthracite mt-3">
              Trois étapes, quatre rendus, zéro post-production.
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                n: "01",
                t: "Déposez ou capturez",
                d: "Glissez un fichier JPG ou PNG (5 Mo max), ou utilisez la caméra de votre appareil.",
              },
              {
                n: "02",
                t: "Lancez la production",
                d: "Nos modèles préparent simultanément les quatre déclinaisons.",
              },
              {
                n: "03",
                t: "Récupérez vos fichiers",
                d: "Téléchargez en PNG ou JPG depuis votre tableau de bord.",
              },
            ].map((s) => (
              <div
                key={s.n}
                className="card-sharp p-8 transition-transform duration-300 hover:-translate-y-1"
              >
                <p className="text-accentblue font-display text-5xl font-bold">
                  {s.n}
                </p>
                <p className="mt-6 font-display font-bold text-xl text-anthracite">
                  {s.t}
                </p>
                <p className="mt-2 text-sm text-mutedink leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-anthracite text-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <p className="uppercase text-xs tracking-[0.18em] text-white/50 mb-4">
              Essai gratuit
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl max-w-xl">
              Testez votre première série en moins d'une minute.
            </h2>
          </div>
          <Link
            to={user ? "/studio" : "/inscription"}
            className="btn-primary"
            data-testid="cta-footer-signup"
          >
            {user ? "Aller à l'atelier" : "Créer mon compte"}
            <ArrowRight size={16} weight="bold" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
