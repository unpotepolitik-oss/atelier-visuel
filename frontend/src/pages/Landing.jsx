import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, Sparkle, Lightbulb, Palette, Cube } from "@phosphor-icons/react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const FEATURES = [
  {
    key: "ghost",
    title: "Mannequin fantôme",
    desc: "Détourage propre sur fond blanc avec effet 3D invisible pour vêtements et accessoires.",
    icon: Cube,
  },
  {
    key: "lifestyle",
    title: "Mise en scène lifestyle",
    desc: "Votre produit plongé dans un décor éditorial, lumière naturelle, narration soignée.",
    icon: Lightbulb,
  },
  {
    key: "recolor",
    title: "Recolorisation",
    desc: "Déclinaisons couleur parfaitement fidèles aux textures, coutures et logos d'origine.",
    icon: Palette,
  },
  {
    key: "enhance",
    title: "Embellissement",
    desc: "Netteté maîtrisée, lumière uniforme, micro-contrastes — qualité studio immédiate.",
    icon: Sparkle,
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="grain" />
        <div className="max-w-7xl mx-auto px-6 lg:px-12 pt-20 pb-24 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 animate-fade-up">
            <p className="eyebrow mb-6">Studio de production visuelle — Paris</p>
            <h1 className="font-display text-[44px] leading-[1.04] sm:text-6xl lg:text-7xl text-anthracite tracking-tight">
              Transformez une photo&nbsp;produit
              <span className="block text-accentblue italic font-medium">en catalogue complet.</span>
            </h1>
            <p className="mt-8 max-w-xl text-base leading-relaxed text-anthracite/70">
              Une seule image suffit pour obtenir quatre déclinaisons prêtes à l'emploi : packshot sur fond blanc, mise en scène lifestyle, variation couleur et retouche studio. Sans retoucheur, sans plateau, sans compromis.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                to="/inscription"
                className="btn-primary"
                data-testid="hero-cta-start"
              >
                Produire une série
                <ArrowRight size={16} weight="bold" />
              </Link>
              <Link
                to="/connexion"
                className="btn-outline"
                data-testid="hero-cta-login"
              >
                J'ai déjà un compte
              </Link>
            </div>
            <ul className="mt-10 grid sm:grid-cols-2 gap-3 text-sm text-anthracite/70">
              {[
                "Trois productions offertes à l'inscription",
                "Rendu en PNG et JPG téléchargeables",
                "Historique privé accessible à tout moment",
                "Conçu pour les marques premium",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle size={16} weight="duotone" className="text-accentblue mt-0.5" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3 animate-scale-in">
              <div className="aspect-[4/5] overflow-hidden rounded-lg border border-surfaceborder">
                <img
                  src="https://images.unsplash.com/photo-1681237398100-4d3b1618b6c4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2ODl8MHwxfHNlYXJjaHw0fHxwZXJmdW1lJTIwYm90dGxlJTIwd2hpdGUlMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3NzUwNDI1Nnww&ixlib=rb-4.1.0&q=85"
                  alt="Packshot fond blanc"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="aspect-[4/5] overflow-hidden rounded-lg border border-surfaceborder translate-y-8">
                <img
                  src="https://images.unsplash.com/photo-1773565744218-d8d11de58362?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODd8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwY29zbWV0aWMlMjBib3R0bGUlMjBsaWZlc3R5bGV8ZW58MHx8fHwxNzc3NTA0MjU2fDA&ixlib=rb-4.1.0&q=85"
                  alt="Mise en scène lifestyle"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="aspect-[4/5] overflow-hidden rounded-lg border border-surfaceborder -translate-y-6">
                <img
                  src="https://images.pexels.com/photos/12146871/pexels-photo-12146871.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                  alt="Variante couleur"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="aspect-[4/5] overflow-hidden rounded-lg border border-surfaceborder translate-y-2">
                <img
                  src="https://images.pexels.com/photos/755992/pexels-photo-755992.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                  alt="Embellissement"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Process */}
      <section id="fonctionnement" className="border-t border-surfaceborder bg-surfacelight/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8 mb-12">
            <div>
              <p className="eyebrow">Fonctionnement</p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-anthracite mt-3 max-w-2xl">
                Trois étapes, quatre rendus, zéro post-production.
              </h2>
            </div>
            <p className="text-sm text-mutedink max-w-sm">
              Notre pipeline reproduit le travail d'un studio complet : détourage, direction artistique, colorimétrie et retouche — automatisés, non approximatifs.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              { n: "01", t: "Déposez l'image", d: "Glissez une photo au format JPEG, PNG ou WebP (jusqu'à 10 Mo)." },
              { n: "02", t: "Lancez la production", d: "Nous préparons simultanément les quatre déclinaisons professionnelles." },
              { n: "03", t: "Récupérez vos fichiers", d: "Téléchargez en PNG ou JPG, directement depuis votre espace." },
            ].map((s) => (
              <div
                key={s.n}
                className="card-sharp p-8 transition-transform duration-300 hover:-translate-y-1"
              >
                <p className="text-accentblue font-display text-5xl font-bold">{s.n}</p>
                <p className="mt-6 font-display font-bold text-xl text-anthracite">{s.t}</p>
                <p className="mt-2 text-sm text-mutedink leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Deliverables */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20">
          <div className="max-w-2xl mb-12">
            <p className="eyebrow">Ce que vous recevez</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl text-anthracite mt-3">
              Un catalogue cohérent, pas un générateur d'images.
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f, i) => (
              <div
                key={f.key}
                className="card-sharp p-6 flex flex-col gap-4 hover:-translate-y-1 transition-transform duration-300"
              >
                <f.icon size={24} weight="thin" className="text-anthracite" />
                <p className="eyebrow">0{i + 1}</p>
                <p className="font-display font-bold text-lg text-anthracite">{f.title}</p>
                <p className="text-sm text-mutedink leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-anthracite text-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <p className="uppercase text-xs tracking-[0.18em] text-white/50 mb-4">Essai gratuit</p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl max-w-xl">
              Testez votre première série en moins d'une minute.
            </h2>
          </div>
          <Link
            to="/inscription"
            className="btn-primary"
            data-testid="cta-footer-signup"
          >
            Créer mon compte
            <ArrowRight size={16} weight="bold" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
